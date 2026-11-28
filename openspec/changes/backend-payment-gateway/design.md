# Design

## Context

- **Port:** `PaymentGateway` in `domain/payment/payment-gateway.port.ts` has two methods:
  - `charge(ChargeRequest)` returns `Result<GatewayCharge, GatewayError>`;
  - `getStatus(id)` returns `Result<TransactionStatus, GatewayError>`.
- **Use cases already handle every outcome:**
  - `CreateAndPayTransaction` turns a charge error into ERROR and releases stock;
  - `SyncTransactionStatus` keeps PENDING on a status error.
- **Wiring:** `app.module.ts` binds `PAYMENT_GATEWAY` to `FakePaymentGateway`.
- **Config:** `loadConfig` validates the environment at startup.
- **Gateway flow:** `docs/architecture.md` §5 ("Gateway integration") fixes the flow, the signature formula, and VOIDED recorded as DECLINED.
- **No keys yet:** the sandbox keys don't exist (decided with the user), so the adapter is written against the gateway's public API docs and unit-tested with a stubbed `fetch`.

## Goals / Non-Goals

**Goals:**

- A drop-in adapter with no change to the domain or the use cases.
- Impossible to point at production by accident.
- Secrets and card tokens never appear in errors or logs.

**Non-Goals:**

- Retries.
- Webhooks.
- Reconciling charges that time out.
- The frontend's acceptance and tokenization calls.

## Decisions

### Endpoints and payloads (verified in the gateway's public docs, 2026-11-28)

Pages read: environments and keys, acceptance tokens, transactions, integrity signature, sandbox test data, errors. Nothing here names the company, and neither will the code.

- **Base URLs:** the sandbox API lives at `https://sandbox.<gateway-domain>/v1` and production at `https://production.<gateway-domain>/v1`. The guard can't hard-code the domain without naming the company, so it requires an `https` URL whose hostname starts with `sandbox.`.
- **Key prefixes:**

  | Key       | Sandbox           | Production        |
  | --------- | ----------------- | ----------------- |
  | Public    | `pub_test_`       | `pub_prod_`       |
  | Private   | `prv_test_`       | `prv_prod_`       |
  | Integrity | `test_integrity_` | `prod_integrity_` |
  | Events    | `test_events_`    | `prod_events_`    |

- **Create:** `POST /transactions` with `Authorization: Bearer <private key>`.
  - Body: `amount_in_cents`, `currency`, `customer_email`, `reference`, `signature`, `acceptance_token`, `accept_personal_auth`, and `payment_method: { type: 'CARD', token, installments }`.
  - Answer: `201`, with `data.id` and `data.status` (always `PENDING` on create).
- **Signature:** lowercase hex SHA-256 of `reference + amountInCents + currency + integritySecret`. Expiration is optional and not used.
- **Read:** `GET /transactions/{id}` with `Authorization: Bearer <private key>`. It returns `data.status`. Without auth, or with the public key, it answers 404.
- **Statuses:** `PENDING`, `APPROVED`, `DECLINED`, `VOIDED` (cards only), `ERROR`.
- **Errors:** `{ error: { type, reason | messages } }`. The codes are 401 (wrong key or environment), 404, 422 (validation, duplicate reference) and 400 (bad acceptance token or payment method).
- **Public key:** the backend calls don't use it. It is still required in `sandbox` mode, so the key set is complete and the live test can use it.
- **Live test only:**
  - acceptance tokens come from `GET /merchants/info` with the header `x-merchant-public-key: <public key>`, at `data.presigned_acceptance.acceptance_token` and `data.presigned_personal_data_auth.acceptance_token`;
  - a card is tokenized with `POST /tokens/cards`, `Authorization: Bearer <public key>`, and the body `{ number, cvc, exp_month, exp_year, card_holder }`, which returns `data.id`;
  - a token can be used only once;
  - test cards: `4242 4242 4242 4242` is APPROVED and `4111 1111 1111 1111` is DECLINED, with any future expiry and any CVC.
- **Tokenization from the test:** the test uses the docs' plain-JSON request. The docs recommend a JWE-encrypted body for browsers, and `frontend-checkout` decides that. A sandbox test card is not real card data.

### Adapter shape

```ts
export class SandboxPaymentGateway implements PaymentGateway {
  constructor(
    private readonly settings: SandboxSettings, // apiUrl, privateKey, integritySecret
    private readonly http: typeof fetch = fetch,
  ) {}
}
```

- **Injectable `fetch`:** tests pass a stub that returns real `Response` objects, so no HTTP mocking library is needed.
- **Signature:** a small exported pure function, `integritySignature(reference, amountInCents, currency, secret)`, which uses `createHash('sha256')` from `node:crypto`.
- **Timeout:** every request uses `signal: AbortSignal.timeout(10_000)`, matching the frontend's API client timeout.
- **Body parsing:** a small type guard checks for a string `id` and a string `status`. Anything else is a `GatewayError('unexpected response')`.
- **Error reasons are fixed strings plus the HTTP status,** for example `charge rejected (422)`. They never include the request or the response body, because the gateway can echo request fields back.

### Status mapping

| Gateway status                             | Transaction status |
| ------------------------------------------ | ------------------ |
| `PENDING`, `APPROVED`, `DECLINED`, `ERROR` | same               |
| `VOIDED`                                   | `DECLINED`         |
| anything else                              | `GatewayError`     |

The charge answer is mapped with the same table, so a charge that answers APPROVED at once is handled too. The use case already accepts any status.

### Selection and the sandbox guard in `loadConfig`

- **New config field:** `loadConfig` returns `paymentGateway: { kind: 'fake' } | { kind: 'sandbox', apiUrl, publicKey, privateKey, integritySecret }`.
- **Validation:**
  - `PAYMENT_GATEWAY` defaults to `fake`;
  - an unknown value fails, naming the variable;
  - with `sandbox`, each key is `required`;
  - the URL must be `https` with a hostname starting with `sandbox.`;
  - the keys must start with the test prefixes.
- **`app.module.ts`** binds `PAYMENT_GATEWAY` from that config, so the module doesn't read the environment.
- **Why an explicit variable** (decided with the user): when keys are merely missing, falling back to the fake would hide the problem. An explicit choice fails loudly.
- **Why check prefixes and the host:** "gateway calls always use the sandbox" is a hard project rule. A startup check makes breaking it impossible, not just unlikely.

### Live sandbox test

- **File and switch:** `sandbox.gateway.sandbox.test.ts` uses `describe.skip` unless `PAYMENT_SANDBOX_TESTS=1`. `pnpm --filter @card-checkout/backend test:sandbox` sets the switch and loads the root `.env` with `node --env-file-if-exists`, because Node refuses `--env-file` inside `NODE_OPTIONS`. With the switch on, the settings go through `loadConfig`, so missing or production keys fail the same way they would at startup.
- **What it does:**
  1. gets an acceptance token and a personal-data token from the merchant endpoint with the public key;
  2. tokenizes the sandbox's approved and declined test cards directly with the gateway, which mirrors what the frontend will do;
  3. charges each card through the adapter, then reads the status until it is final (up to about 30 s).
- **Card data:** the test card numbers are the gateway's published sandbox cards. They live only in this test and never pass through our API code.
- **CI:** never sets the switch, so CI makes no external calls.
- **Coverage:** the file runs no adapter code when skipped. Coverage comes from the unit tests.

## Risks / Trade-offs

- **[Risk] Field names or endpoints differ from what the docs suggest.** → Task 1.1 verifies them first, the unit tests encode them, and the live test confirms them once the keys exist.
- **[Risk] Nobody can run the live test until the keys exist.** → The change is complete without it. A task leaves it as a manual step for the user, and the README explains how to run it.
- **[Trade-off] No retries.** → A failed charge already ends as ERROR with stock released, and a failed status read keeps PENDING so polling retries. Retrying a charge without idempotency at the gateway risks charging twice.
- **[Trade-off] A charge timeout ends as ERROR even though the gateway might have charged.** → Already listed as a future improvement (reconcile by reference). Sandbox only, so nothing is really charged.
