# Proposal

## Why

Every purchase currently ends as ERROR, because the payment port is bound to a placeholder that fails all charges. The challenge needs a working checkout against the gateway sandbox. The gateway's current docs also require two acceptance tokens on every charge (terms, and personal-data authorization), and our API only accepts one.

## What Changes

- **`HttpPaymentGateway` adapter** in `src/infrastructure/payment-gateway/`, using Node's built-in `fetch` with a timeout. It implements the existing `PaymentGateway` port:
  - `charge` signs the request with the integrity secret: `sha256(reference + amountInCents + currency + integritySecret)`. It creates the transaction with the private key and returns the gateway's transaction id and status.
  - `getStatus` reads a transaction's status with the private key.
  - The gateway's `VOIDED` status is recorded as DECLINED.
  - An HTTP error, timeout, network failure or unexpected response becomes a `GatewayError`. The existing use cases already turn that into ERROR at charge time, and keep the transaction PENDING during sync.
- **Second acceptance token:** `POST /transactions` takes `personalDataAuthToken`, alongside `acceptanceToken`. Both are forwarded to the gateway and never stored. **BREAKING** for the request contract; no client exists yet.
- **Gateway settings at startup:** `PAYMENT_API_URL`, `PAYMENT_PRIVATE_KEY` and `PAYMENT_INTEGRITY_SECRET` are now required. Startup refuses production keys (`pub_prod_`, `prv_prod_`, `prod_integrity_`) and a production API host, so gateway calls can only reach the sandbox.
- **Placeholder removed:** `NotConfiguredPaymentGateway` is deleted and the module binds the real adapter.
- **Manual sandbox test:** `pnpm --filter @card-checkout/backend test:sandbox` runs against the real sandbox when keys are present in `.env`. It covers an approved card, a declined card and status polling. It is not part of `pnpm test` or CI, because CI has no gateway keys.

**Out of scope:**

- card tokenization and fetching acceptance tokens (the frontend does both with the public key, in `frontend-checkout`);
- webhooks;
- voiding or refunding;
- reconciling a charge that timed out (listed as a future improvement);
- adding gateway secrets to CI.

## Capabilities

### New Capabilities

- `payment-gateway`: how the backend talks to the gateway sandbox. Covers request signing, the charge and status calls, status mapping, failure handling, and sandbox-only keys.

### Modified Capabilities

- `payments`: the charge also carries the personal-data authorization token.
- `http-api`: the create-transaction body requires `personalDataAuthToken`, and startup validation covers the gateway settings.

## Impact

- **`apps/backend`:**
  - new adapter and tests; the placeholder is deleted;
  - `ChargeRequest` and `CreateAndPayInput` gain `personalDataAuthToken`;
  - the DTO, the config and the module binding change;
  - new `test:sandbox` script and its Jest config.
- **`packages/contracts`:** `CreateTransactionRequest.personalDataAuthToken`.
- **Docs:** `.env.example` comments, the README (sandbox keys, test cards, the sandbox test) and `docs/architecture.md` (the two acceptance tokens, the `VOIDED` mapping, the status query needing the private key).
- **No new dependencies.**
