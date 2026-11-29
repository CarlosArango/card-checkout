# Design

## Context

See proposal.md for the why. What shapes the approach:

- `CheckoutPage` is a placeholder `Modal` rendered in `ProductPage`'s `<Outlet>`. The store has only the RTK Query slice, and nothing is persisted yet.
- The API contract is fixed: `CreateTransactionRequest` and the rules in `create-transaction.dto.ts`.
- The backend's fake gateway parses `^tok_fake_(\d{4})_\S+$`.
- The deployed CSP already allows `connect-src` to the sandbox origin.
- There are no sandbox keys. Gateway endpoints come from its public docs.

## Goals / Non-Goals

**Goals:**

- Card data has one short path: form state → tokenizer → token in memory.
- `frontend-summary-and-status` only replaces the summary placeholder, with every input it needs already available.

**Non-Goals:**

- A form library, or a schema validation library. Twelve fields with one pure validator each don't need one.
- Defending against scripts running on our own origin. CSP is the control for that, and encryption doesn't help there.

## Decisions

### Plain `fetch` for the gateway, never RTK Query

RTK Query puts mutation results in the `api` slice and arguments in dispatched actions, so a `tokenizeCard` mutation would put the number, CVC and token in Redux. The tokenizer is a plain async function in `infrastructure/payment-gateway/`.

**Consequence for the next change:** `POST /transactions` carries the token, so it must not be an RTK Query mutation taking the token as an argument. `docs/architecture.md` §4 currently lists `createTransaction` with `invalidatesTags`; this change corrects it to a plain call that dispatches `baseApi.util.invalidateTags`.

### The token lives in a layout route

```
products/:productId              ProductPage     <Outlet context={{ soldOut }}>
└─ checkout                      CheckoutFlow    holds { productId, token } in useState
   ├─ (index)                    CheckoutPage    form modal
   └─ summary                    SummaryPage     guard + placeholder
```

- `CheckoutFlow` passes `{ soldOut, cardToken, setCardToken }` through its outlet context. React state dies on refresh and when leaving the checkout, which is the behavior the spec wants.
- The context types live in `state/checkout/`, because a page can't import from another page.
- `CheckoutPage` clears the token on mount, so Back always asks for the card and at most one token exists. The gateway's tokens are single use anyway.
- The stored token is tied to its `productId`, because React Router keeps `CheckoutFlow` mounted when only the param changes.
- **Sold-out redirect is in `CheckoutPage` only.** `SummaryPage` must not redirect: paying for the last unit invalidates the product, and its stock becomes 0 while the summary is still open.
- **Rejected:** `location.state` (persisted in the browser history), a module-level variable (survives navigation and leaks between tests), keeping the form mounted under the summary (keeps the number and CVC in memory longer).

### State and persistence

`state/checkout/checkoutSlice.ts`:

```ts
type CheckoutState = {
  details: { email; fullName; phone; address; city; region; postalCode }; // drafts as typed; normalized on submit
  installments: number;
  submitted: { productId: string; brand: CardBrand; last4: string } | null;
};
```

- `submitted` is written on a successful tokenization. It is the guard's "previous step" and tells the form to ask for the card again. Opening another product's checkout clears it.
- `step` from the architecture's list is dropped: the URL is the step. `transactionId` and `idempotencyKey` arrive with the change that uses them, bumping the version. `recipientName` and the delivery phone are the customer's.
- `infrastructure/storage/checkoutStorage.ts` reads and writes `card-checkout:checkout:v1` and checks every field's type. `makeStore` loads it as preloaded state and subscribes, writing only when the slice reference changes. Both operations swallow storage exceptions.
- Drafts are saved on blur, so nothing is written per keystroke. A successful submit writes the trimmed, normalized details and installments together with `submitted`, because Enter submits without a blur, and the next change builds the request body from the slice. Name on card is card data and is not saved.
- Personal data in `localStorage` is accepted: the challenge requires progress to survive a refresh. The next change clears it once the purchase is approved.

### Tokenizer

```ts
type Card = { number: string; cvc: string; expMonth: string; expYear: string; holder: string };
type TokenizeResult =
  { ok: true; token: string } | { ok: false; kind: 'rejected' | 'network' | 'unavailable' };
type TokenizeCard = (card: Card, signal: AbortSignal) => Promise<TokenizeResult>;
```

- `fake.ts`: `tok_fake_${last4}_${crypto.randomUUID()}`.
- `sandbox.ts`, endpoints from the gateway's payment methods page (read 2026-11-28):
  1. `GET /tokens/keys/tokenization` → `data.publicKey` (PEM);
  2. compact JWE of `{ number, cvc, exp_month, exp_year, card_holder }`, header `{ alg: 'RSA-OAEP-256', enc: 'A256GCM' }`;
  3. `POST /tokens/cards` with `{ payload }` → `data.id`.
     Both requests send `Authorization: Bearer <public key>`.
- One `AbortController`, aborted by a 10 s timer or by the caller's signal, covers both requests. (`AbortSignal.any` is missing from older Safari versions.) A cancelled form ignores the result.
- `index.ts` picks one from the build-time constant `__PAYMENT__` and loads `sandbox.ts` with a dynamic `import()`, so `jose` isn't in the fake bundle. A chunk that fails to load is `network`.
- `renderApp` takes an optional tokenizer, and the app gets it through a small React context, so page tests can stub success, failure and pending.

### Encrypt with `jose`

The docs recommend the encrypted form by default and their sample uses `jose`. HTTPS already protects the transport; encryption adds that intermediaries logging request bodies, such as browser extensions or proxies, never see a plain card.

- **Rejected, plain JSON:** simpler, but against the gateway's default recommendation.
- **Rejected, hand-written JWE on WebCrypto:** about 30 lines, but our own crypto assembly to maintain.
- **Checked under Jest:** a round trip with `jose` 6.2.18 passes in Jest's `node` environment. The project's jsdom environment doesn't expose `crypto.subtle`, so the sandbox tests use `@jest-environment node`. `crypto.randomUUID` does exist in jsdom.
- **Fallback:** if `jose` fails under ts-jest, task 1.1 stops and the hand-written helper goes to the user as a decision.

### Build-time gateway mode

`src/infrastructure/payment-gateway/paymentConfig.ts` is a pure function from the `VITE_*` record to `{ kind: 'fake' } | { kind: 'sandbox', apiUrl, publicKey }`. `vite.config.ts` calls it and defines `__PAYMENT__`, so it is unit-tested without running Vite. Jest sets `__PAYMENT__` to fake. The URL guard checks `https:` and a `sandbox.` hostname prefix, as in the backend, which can't name the domain.

In sandbox mode the gateway URL and public key end up in the public bundle. That is inherent to browser tokenization; neither is secret, and neither is in the repository. In GitHub they are secrets so they stay out of workflow logs.

### Form

- `pages/checkout/`: `CheckoutFlow`, `CheckoutPage`, `SummaryPage`, `components/CardForm`, `components/DeliveryFields`, `hooks/useFieldErrors`, `validation/`.
- Card rules are pure functions in `domain/` (`luhn`, `detectBrand`, `expiry`), with the clock passed in.
- Card values are `useState` in the form, cleared after tokenization and dropped on unmount. Formatting keeps the caret at the end; editing mid-number is a known limitation.
- Continue sits in the modal footer and submits with the `form` attribute. A ref blocks a second submit, because state updates are too late for a fast double press.
- Installment chips: 1, 2, 3, 6, 12, 24, 36.
- **Brands:** every detected brand can be submitted, although the docs name only Visa and Mastercard for cards. The gateway decides, and an unsupported brand shows the rejected message. The docs state no minimum for the holder name, so it only has to be non-empty.
- The next change's summary reads `checkoutSlice` and the outlet context, and nothing from the form.

## Risks / Trade-offs

- **[Risk] The sandbox path can't be run without keys.** → Tests decrypt the real JWE with a generated key pair. A manual check against the live sandbox stays open until the keys exist, and the PR says so.
- **[Risk] Real CORS behavior of the gateway is unverified.** → Same manual check. The fake mode doesn't depend on it.
- **[Risk] Frontend and API modes differ locally.** → `.env.example` lists both variables together, and the README says to change them together. The symptom is an ERROR purchase, not a charge.
- **[Trade-off] A refresh or Back after tokenizing asks for the card again.** → The alternative is storing the token, which the project forbids.
- **[Trade-off] Contact and delivery data stay in `localStorage` until a purchase completes.** → Required by the challenge; no card data is there.
- **[Risk] Fixtures copied from the docs leak the company's name** (sample JWTs carry its domain in base64, which a name search misses). → Fixtures are written from scratch on `example.com`.
