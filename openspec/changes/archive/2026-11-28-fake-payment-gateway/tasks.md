# Tasks

## 1. Contract and port

- [x] 1.1 Add `personalDataAuthToken` to `CreateTransactionRequest` in `packages/contracts`
- [x] 1.2 Add `personalDataAuthToken` to `ChargeRequest` and `CreateAndPayInput`, and pass it to the charge in `CreateAndPayTransaction`; update its tests to assert both tokens are forwarded
- [x] 1.3 Add `personalDataAuthToken` (`Text(512)`) to `CreateTransactionDto` and map it in `TransactionsController`; add a 400 test for a missing token and update the existing request fixtures

## 2. Fake gateway

- [x] 2.1 Create `FakePaymentGateway` in `src/infrastructure/payment-gateway/fake.gateway.ts`. `charge` parses the token's last four digits, picks the final status and answers PENDING with id `fake_<STATUS>_<uuid>`. `getStatus` parses the id. An unrecognized token or id is a gateway error.
- [x] 2.2 Unit tests:
  - `4242`, `1111` and other digits;
  - an unrecognized token;
  - a charge and a status read round trip;
  - an unknown id;
  - a fixed `generateId`
- [x] 2.3 Bind `PAYMENT_GATEWAY` to `FakePaymentGateway` with `randomUUID` in `AppModule`; delete `NotConfiguredPaymentGateway` and its test
- [x] 2.4 Add an HTTP test through the real module: an approved-card purchase answers PENDING, and `GET /transactions/:id` then returns APPROVED; a declined card ends DECLINED with stock released

## 3. Docs and checks

- [x] 3.1 Update the README (the fake gateway, its test cards and token format, the placeholder note removed) and `docs/architecture.md` (the fake binding until the real adapter, the two acceptance tokens)
- [x] 3.2 Run lint, typecheck, format check and tests with coverage, and confirm coverage stays above 80%
- [x] 3.3 Check that nothing added names the gateway company
