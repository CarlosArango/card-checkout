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

### Endpoints and payloads come from the public docs, verified first

- Task 1.1 reads the gateway's current public docs and records in this design, before coding:
  - the sandbox base URL and host;
  - the key prefixes for test keys;
  - the transactions endpoint and its body fields (amount in cents, currency, signature, customer email, reference, payment method with type CARD, token and installments, acceptance token, personal-data auth token);
  - the response shape (`data.id`, `data.status`);
  - the status read endpoint and the auth it needs.
- The architecture doc says to verify each endpoint in the docs, and the field names are the riskiest guess in this change, so they are confirmed before the code depends on them.
- The docs and code never name the company. Constants use generic names (`SANDBOX_HOST`, `TEST_KEY_PREFIXES`).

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
  - the URL must be `https`, on the sandbox host;
  - the keys must start with the test prefixes.
- **`app.module.ts`** binds `PAYMENT_GATEWAY` from that config, so the module doesn't read the environment.
- **Why an explicit variable** (decided with the user): when keys are merely missing, falling back to the fake would hide the problem. An explicit choice fails loudly.
- **Why check prefixes and the host:** "gateway calls always use the sandbox" is a hard project rule. A startup check makes breaking it impossible, not just unlikely.
- **The public key** isn't used by the backend calls, as far as the docs say so far. It is still validated, because the live test needs it to tokenize, and so that the configured keys belong to one sandbox account. If the docs show it is unused, task 1.1 drops it from the required list.

### Live sandbox test

- **File and switch:** `sandbox.gateway.sandbox.test.ts` uses `describe.skip` unless `PAYMENT_SANDBOX_TESTS=1` and the keys are set.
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
