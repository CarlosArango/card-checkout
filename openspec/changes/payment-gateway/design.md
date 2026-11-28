# Design

## Context

The `PaymentGateway` port (`src/domain/payment/payment-gateway.port.ts`) already defines `charge` and `getStatus`. The use cases already turn its results into transaction outcomes:

- `CreateAndPayTransaction` records the outcome, or ERROR on a gateway error;
- `SyncTransactionStatus` keeps the transaction PENDING on a gateway error.

The module binds `NotConfiguredPaymentGateway`, so every purchase ends as ERROR today. This change adds the real adapter and the settings it needs. The domain and use-case logic stay as they are, apart from carrying one more token.

Facts from the gateway's public docs that shape the design:

- Charges are `POST {api}/transactions` with the private key as a bearer token. The answer is 201 with `data.id` and `data.status` (usually PENDING).
- A transaction's status is `GET {api}/transactions/{id}`. It needs the private key; without it the gateway answers 404.
- Statuses: PENDING, APPROVED, DECLINED, VOIDED, ERROR.
- Every charge needs two acceptance tokens: `acceptance_token` (terms) and `accept_personal_auth` (personal-data authorization). The frontend gets both with the public key.
- The integrity signature is SHA-256 hex of `reference + amountInCents + currency + integritySecret`.
- Sandbox cards: 4242 4242 4242 4242 is approved, 4111 1111 1111 1111 is declined.

## Goals / Non-Goals

**Goals:**

- A real charge and status read against the sandbox, behind the existing port.
- No path where the card token or a key reaches logs, errors or responses.
- Startup cannot point the API at production credentials.

**Non-Goals:**

- Webhooks: status comes from polling `GET /transactions/:id`.
- Voids and refunds.
- Reconciling a charge whose answer was lost to a timeout.
- Fetching acceptance tokens or tokenizing cards; the frontend does both.

## Decisions

### Adapter on built-in `fetch`, with an injected `fetch` for tests

`HttpPaymentGateway` takes `{ apiUrl, privateKey, integritySecret, timeoutMs, fetch }`. Production passes `globalThis.fetch` and 10 seconds. Unit tests pass a stub that records the request and returns canned answers, so no test touches the network.

- **Why:** Node 26 ships `fetch` and `AbortSignal.timeout`, so no HTTP client dependency is needed.
- **Alternative rejected:** `nock` or `msw`. They intercept globally and add a dependency, and the injected function is simpler.

### One private `request` helper; every failure becomes a `GatewayError`

`charge` and `getStatus` share a helper that:

- sends the request with the bearer key and the timeout signal;
- catches network and abort errors;
- rejects non-2xx answers with the reason `gateway responded <status>`;
- parses the JSON.

A small parser then checks that `data.id` and `data.status` are strings and that the status is known, and returns `gateway returned an unexpected response` otherwise.

- **Reasons are fixed strings:** they never include the request, the response body or the thrown error message.
- **Why:** the response body can echo request fields, and the request holds the card token and is sent with the key. Fixed reasons keep both out of logs by construction.

### VOIDED maps to DECLINED

The domain has no VOIDED state. A voided card transaction means no money moved, which is DECLINED from the customer's point of view. Any other unknown status is a gateway error, so the transaction stays PENDING on sync and can be retried rather than guessed.

### Signature computed in the adapter

`sha256(reference + amountInCents + currency + integritySecret)` uses `node:crypto` inside the adapter. The secret never leaves infrastructure, and the port stays free of gateway details.

### `personalDataAuthToken` added to the API and the port

- **Request field:** `CreateTransactionRequest`, `CreateTransactionDto` (`Text(512)` like `acceptanceToken`), `CreateAndPayInput` and `ChargeRequest` gain `personalDataAuthToken`.
- **Naming:** it describes what the token is. The adapter maps it to `accept_personal_auth`.
- **Not stored:** like the acceptance token, it is only passed to the charge.
- **Alternative rejected:** making it optional. The docs require both tokens, and an optional field would just move the failure to the gateway.

### Sandbox-only configuration

`loadConfig` gains `payment: { apiUrl, privateKey, integritySecret }`:

- **`PAYMENT_API_URL`:** must be https, and its host must not start with `production.`. It is normalized without a trailing slash.
- **`PAYMENT_PRIVATE_KEY`:** must not start with `prv_prod_`.
- **`PAYMENT_INTEGRITY_SECRET`:** must not start with `prod_integrity_`.

Each check names its variable.

- **Why reject production rather than require `_test_`:** challenge environments may use sandbox prefixes other than `_test_` (for example staging-style test keys). Rejecting the known production markers keeps those working and still blocks production.
- **What is not read:** `PAYMENT_PUBLIC_KEY` and `PAYMENT_EVENTS_SECRET` stay in `.env.example`, but the backend doesn't read them: the public key is a frontend setting, and events are out of scope.

### Manual sandbox test outside CI

`src/infrastructure/payment-gateway/http.gateway.sandbox.ts` runs under `jest.sandbox.config.mjs`, started with `pnpm --filter @card-checkout/backend test:sandbox`. It loads `.env` and skips with a message when the keys are missing. It then:

1. fetches acceptance tokens with the public key;
2. tokenizes the approved and the declined test cards;
3. charges both through the adapter;
4. polls `getStatus` until it is final or 30 seconds pass.

It needs the public key, so it reads `PAYMENT_PUBLIC_KEY` directly (test-only code).

- **File naming:** the default Jest config only matches `*.test.ts`, so `pnpm test` and CI never run this file.
- **Coverage:** `collectCoverageFrom` excludes `*.sandbox.ts`.

## Risks / Trade-offs

- **A charge that times out may have gone through at the gateway.** It is recorded as ERROR and the stock is released. Mitigation: the 10 s timeout is generous; reconciling by reference is listed as a future improvement in the docs.
- **The gateway's API can change.** Its docs note retired endpoints. Mitigation: the response parser checks the shape and fails closed, and the sandbox test catches drift when run.
- **CI cannot prove the live integration.** Mitigation: unit tests pin the exact request and the mapping, and the README documents how to run the sandbox test.
- **Breaking request contract.** No client exists yet; the frontend is built against the new shape.
