# Proposal

## Why

The API still charges through `FakePaymentGateway`. The challenge requires real charges against the payment gateway's sandbox, so the backend needs an adapter that calls the sandbox API, behind the existing `PaymentGateway` port, with no change to the use cases.

## What Changes

- **`SandboxPaymentGateway`:** a new adapter in `apps/backend/src/infrastructure/payment-gateway/` that implements the port with the platform `fetch`:
  - **charge:** creates the gateway transaction with the private key, the integrity signature `sha256(reference + amountInCents + currency + integritySecret)`, the card token, both acceptance tokens, installments, the customer email and the reference;
  - **status:** reads the gateway transaction by id;
  - **status mapping:** `PENDING`, `APPROVED`, `DECLINED` and `ERROR` map one to one, and `VOIDED` is recorded as `DECLINED`;
  - **failures:** network errors, timeouts (10 s), non-2xx answers and unexpected bodies become a `GatewayError` that never includes the card token or keys.
- **Adapter selection:** a new `PAYMENT_GATEWAY` variable, `fake` or `sandbox`, validated at startup.
  - `sandbox` requires `PAYMENT_API_URL`, `PAYMENT_PUBLIC_KEY`, `PAYMENT_PRIVATE_KEY` and `PAYMENT_INTEGRITY_SECRET`, or the API refuses to start.
  - **Sandbox only:** the API refuses keys that aren't sandbox (test) keys, and an API URL that isn't the sandbox's.
  - Local development and the test suite keep `fake` as the default.
- **Live sandbox test:** an opt-in test (`PAYMENT_SANDBOX_TESTS=1` plus keys in `.env`) charges the sandbox's approved and declined test cards end to end. It is skipped in CI and whenever the keys are missing.
- **Docs:** the architecture doc's gateway section and the README describe the selection, the variables and how to run the live test.

The sandbox keys don't exist yet, so the adapter is built from the gateway's public docs and unit-tested with a stubbed `fetch`. The live test runs once the user adds the keys to `.env`.

**Out of scope:**

- the frontend's acceptance tokens and card tokenization (`frontend-checkout`);
- webhooks (left out by the architecture);
- retries;
- the AWS wiring of the keys (`infra-cdk` reads them from SSM);
- reconciling a charge that times out (listed as a future improvement in the architecture).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `payment-gateway`: adds the sandbox adapter's behavior (signature, request, status mapping, failures, secrets never leaked) and the startup selection between the fake and the sandbox adapters.

## Impact

- **Code:**
  - `apps/backend/src/infrastructure/payment-gateway/sandbox.gateway.ts` and its tests;
  - `config.ts` (gateway settings);
  - `app.module.ts` (provider chosen from config).
- **Dependencies:** none. It uses Node's `fetch`, `AbortSignal.timeout` and `node:crypto`.
- **Config:** `.env.example` gains `PAYMENT_GATEWAY=fake`.
- **Use cases and domain:** unchanged. The port already returns `Result<…, GatewayError>`, and the use cases already handle errors and PENDING.
- **Coordinates with `infra-cdk`,** which sets `PAYMENT_GATEWAY` and loads the `PAYMENT_*` values from SSM on AWS.
