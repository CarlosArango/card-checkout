# Design

## Context

See proposal.md for the why. What shapes the approach:

- `SummaryPage` is a placeholder `Modal` with a guard. The card token is in `CheckoutFlow`'s memory, and everything else the request body needs is in `checkoutSlice`.
- `POST /transactions` validates the body, token included, before looking the idempotency key up, and no route finds a transaction by key.
- `GET /products/:id` returns the price and both fees, but no total.
- In fake mode a charge answers PENDING, and the first status read gives the final status.
- The API's gateway call may take 10 s, and the Lambda times out at 15 s.
- **Acceptance endpoint, checked on 2026-11-29** against the gateway's docs and its sandbox, with a made-up key:
  - the documented call is `GET /merchants/info` with the header `x-merchant-public-key`. Its answer has `acceptance_token` (about 350 characters) and `permalink` under `data.presigned_acceptance` and `data.presigned_personal_data_auth`;
  - the preflight for `/merchants/info` answers without CORS headers, so a browser blocks the call;
  - the older `GET /merchants/:public_key` works from a browser, but the docs say it stops being available on 2026-10-31. It still answers.
  - the preflights for both tokenization endpoints allow `Authorization` and `Content-Type` from any origin, so the previous change's calls should work from the browser.

## Goals / Non-Goals

**Goals:**

- A customer is never charged twice for one press of Pay, whatever fails in between.
- The browser displays money and never adds it.

**Non-Goals:**

- Recovering a payment without entering the card again (see Risks).
- Cancelling a payment once sent.

## Decisions

### The API fetches the acceptance documents

`PaymentGateway` gains `getAcceptance(): Promise<Result<Acceptance, GatewayError>>`, with `Acceptance = { terms, personalData }`, each `{ token, url }`. `GetAcceptance` calls it and `GET /acceptance` returns it.

- **Sandbox:** `GET /merchants/info` with the public key, the same 10 s timeout and fixed error reasons. Both tokens must be non-empty and at most 512 characters, the limit `POST /transactions` accepts. Both links must be `https`, because the frontend renders them.
- **Fake:** `acc_fake` and `auth_fake`, with links on `https://example.com`.
- **HTTP:** a `GatewayError` becomes 502 here. `docs/architecture.md` says it never reaches HTTP, and that stays true for the charge and the sync, so the text is narrowed.
- The frontend reads it with RTK Query, not kept after unmount. The tokens aren't card data, so they may be in the store, but not in browser storage.
- **Rejected:** the older URL (past its end date) and calling `/merchants/info` from the browser (blocked).

### The total comes from the backend

`GetProduct` calls `calculateTotals(price, 1, fees)` and the product detail gains `totalInCents`. `ProductPage` passes the product through its outlet context as `{ product }`, replacing `{ soldOut }`, because a page can't import another page's API.

### Payment attempt

```ts
type CheckoutState = {
  details: CheckoutDetails;
  installments: number;
  submitted: SubmittedCheckout | null;
  attempt: { productId: string; idempotencyKey: string } | null;
  transactionId: string | null;
};
```

Pay uses the saved attempt's key when it belongs to this product, or a new UUID, and saves it **before** sending. `infrastructure/api/createTransaction.ts` is a plain `fetch` (the body carries the card token) with a 20 s timeout, longer than the Lambda's. It returns a union, and never an error holding request or response content:

| Answer                                                        | Result        | Attempt  | What the customer sees                             |
| ------------------------------------------------------------- | ------------- | -------- | -------------------------------------------------- |
| 201 with a valid id, any status                               | `recorded`    | cleared  | the status page                                    |
| 409 `InsufficientStock`                                       | `sold-out`    | cleared  | just sold out; back to the product                 |
| 404 `ProductNotFound`                                         | `unavailable` | cleared  | not available; back to the store                   |
| 400                                                           | `invalid`     | **kept** | check the details; back to the form                |
| network, timeout, 429, 5xx, other 409, unreadable or odd body | `unknown`     | **kept** | could not confirm; paying again won't charge twice |

- **400 keeps the attempt** because validation runs before the key lookup: after an earlier unknown result it proves nothing.
- **404 and 409 clear it** because the backend looks the key up first. One race breaks that: while the first attempt for the last unit is being recorded, a retry finds no key, waits for the row lock, then sees no stock. `CreateAndPayTransaction` therefore looks the key up again when recording fails with `InsufficientStock`.
- **Other products** don't touch the attempt. It is replaced only when Pay is pressed on another product.
- **A recorded answer** saves `transactionId`, clears `attempt` and navigates with `replace`, so Back doesn't return to a summary. `submitted` stays, so the guard doesn't redirect first and Try again finds the form filled in.
- **Product cache:** `Product` tags are invalidated on `recorded`, `sold-out`, `unavailable`, and on the final status. Both product pages already refetch on mount; invalidating drops the cached copy, so old stock doesn't show first.

### Leaving while paying

Closing can't cancel a charge, so while paying the dialog shows "Processing your payment", has no close control, ignores Esc, and `useBlocker` blocks navigation. A ref, not state, guards Pay and the blocker: state is too late for a fast second press and for the success navigation. A request is never aborted on unmount. Refresh and tab close can't be blocked, and the saved key covers them.

### Summary on the Backdrop

`SummaryPage` renders the design system's `Backdrop`, as the architecture says, holding a `role="dialog"` panel with `useFocusTrap` and an Esc handler. It scrolls inside the panel at 320 px. **Rejected:** `Modal`, which is the bottom sheet of step 2; the summary is a different surface.

### Acceptance

Two checkboxes, unchecked, one per document, as the docs ask. Links open in a new tab with `rel="noopener noreferrer"`. Pay is disabled, with the reason shown, until both are checked. Documents are fetched when the summary opens and not refreshed at Pay: the customer must accept what they were shown. If the tokens expire first (about one hour), the charge ends as ERROR and Try again fetches new ones.

### Status page

`pages/transaction-status/` with `getTransaction` in RTK Query and `useTransactionPolling`:

- every 2 s, then every 5 s after 30 s, when the delay message appears; stops on a final status or a 404;
- a failed poll keeps the last answer and polling continues; only a failed first load shows an error with Retry;
- the status text is in one `aria-live` region that stays mounted;
- on APPROVED, `purchaseCompleted(id)` resets the slice only if `id` is the saved `transactionId`, so reopening an old purchase doesn't wipe a new draft. That is the field's only use;
- ERROR says the payment could not be completed, and doesn't promise that nothing was charged: a charge that timed out may exist at the gateway.

### Storage

The key becomes `card-checkout:checkout:v2`. Loading removes the v1 entry, so personal data isn't left behind under a key nothing clears. `attempt` and `transactionId` are validated as UUIDs.

### Test helpers

`mockApi` gains method-aware routes (`POST /transactions`), exposes the requests it received, and can hold a reply back. `renderApp` can set `userEvent`'s `advanceTimers` for polling tests.

## Risks / Trade-offs

- **[Trade-off] After a refresh mid-payment the customer types the card again to learn the result.** → Safe, with no new API surface. A lookup by key would be smoother, but it is another public route and still has to handle "not recorded yet". Left as a future improvement.
- **[Trade-off] Paying again after an unknown result returns the first transaction even if the details were edited since.** → The alternative is a second charge. The form's message says it is checking the last payment.
- **[Risk] A transaction whose request died before the charge answered stays PENDING with no gateway id.** → It polls with the delay message and a link back. Reconciling it is already listed as a future improvement.
- **[Risk] The acceptance call is unverified with real keys.** → Adapter tests with invented fixtures. The opt-in live test is changed to use the adapter's own `getAcceptance`.
- **[Risk] Mixed versions during a deploy:** a cached frontend with the new API keeps working, as both contract changes are additions. A new frontend against the old API would lack the total, but `cdk deploy` ships both.
- **[Risk] The gateway's links contain its company name.** → They exist only at runtime. Fixtures use `example.com`, and link text is generic.
