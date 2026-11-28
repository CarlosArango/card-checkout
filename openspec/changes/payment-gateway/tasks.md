# Tasks

## 1. Contract and port

- [ ] 1.1 Add `personalDataAuthToken` to `CreateTransactionRequest` in `packages/contracts`
- [ ] 1.2 Add `personalDataAuthToken` to `ChargeRequest` and `CreateAndPayInput`, and pass it to the charge in `CreateAndPayTransaction`; update its tests to assert both tokens are forwarded
- [ ] 1.3 Add `personalDataAuthToken` (`Text(512)`) to `CreateTransactionDto` and map it in `TransactionsController`; add a 400 test for a missing token and update the existing request fixtures

## 2. Configuration

- [ ] 2.1 Extend `loadConfig` with `payment { apiUrl, privateKey, integritySecret }`: required, https URL without a trailing slash, production host and key prefixes rejected, errors naming the variable
- [ ] 2.2 Add config tests for each missing variable, a non-https URL, a production host, a `prv_prod_` key and a `prod_integrity_` secret; add the variables to `testConfig`

## 3. Adapter

- [ ] 3.1 Create `HttpPaymentGateway` in `src/infrastructure/payment-gateway/http.gateway.ts`: shared request helper (bearer key, timeout, fixed failure reasons), signature, `charge` and `getStatus`, status mapping with VOIDED → DECLINED
- [ ] 3.2 Unit tests with a stub `fetch`:
  - exact charge URL, headers and body, including the known signature for a fixed input;
  - status mapping for every gateway status, and an unknown status;
  - HTTP 4xx/5xx, a network error, a timeout and a malformed body;
  - error reasons never contain the card token or a key
- [ ] 3.3 Bind `PAYMENT_GATEWAY` to `HttpPaymentGateway` in `AppModule` with `globalThis.fetch` and a 10 s timeout; delete `NotConfiguredPaymentGateway` and its test; make the controller tests override the binding with a fake

## 4. Sandbox test

- [ ] 4.1 Add `jest.sandbox.config.mjs`, the `test:sandbox` script and the `*.sandbox.ts` coverage exclusion
- [ ] 4.2 Write `http.gateway.sandbox.ts`: skip without keys; fetch acceptance tokens, tokenize the approved and declined test cards, charge both, and poll until final
- [ ] 4.3 Run it against the sandbox with the keys in `.env` and record the outcome in the PR

## 5. Docs and checks

- [ ] 5.1 Update `.env.example` comments, the README (sandbox keys, test cards, `test:sandbox`, the placeholder note removed) and `docs/architecture.md` (the two acceptance tokens, the VOIDED mapping, the private-key status read, the timeout trade-off)
- [ ] 5.2 Run lint, typecheck, format check and tests with coverage, and confirm coverage stays above 80%
- [ ] 5.3 Check that nothing added names the gateway company: `git grep -i` for the name over the diff
