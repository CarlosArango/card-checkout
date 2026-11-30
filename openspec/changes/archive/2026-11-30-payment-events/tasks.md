# Tasks

## 1. Charge results

- [x] 1.1 Add `ChargeRejected`, return it from both adapters, and keep the id of a charge with an unknown status. Make the pay use case record ERROR only for a rejection and leave an unclear charge pending. Verify: tests for every scenario changed in `payments`, and for the rejected, unclear and unknown-status scenarios in `payment-gateway`; the unclear test asserts that nothing is written

## 2. Configuration

- [x] 2.1 Require `PAYMENT_EVENTS_SECRET` with its `test_events_` prefix in sandbox mode, load it from the `events-secret` parameter, and update `.env.example`. Verify: config, AWS loader and infra tests cover the missing and production secrets, and the template still holds no secret values

## 3. Events

- [x] 3.1 Add `confirmEvent` to the port, the sandbox adapter and the fake. Verify: tests for every scenario of "Only genuine sandbox events are accepted" and "The checksum covers the properties each event lists", the unsigned id, the read-back request, its failure, and `__proto__` paths, with events signed by a made-up secret
- [x] 3.2 Add `findByReference` to the repository and the `HandlePaymentEvent` use case. Verify: use case tests for matching, not matching, final and unknown purchases, and a PostgreSQL test that two simultaneous declined results release the stock once
- [x] 3.3 Add `POST /payment-events` with its `EventRejected` mapping and OpenAPI description. Verify: HTTP tests through the real pipe for 200, 401 and 502, that nothing leaks into responses or logs, and that the document lists eight routes

## 4. Documentation

- [x] 4.1 Update `docs/architecture.md` (what is left out, errors, routes, adapter, variables, future improvements) and the README (SSM command, events URL, current limits). Verify: every variable and route in the code appears in the documents, and no file names the gateway company

## 5. Integration

- [x] 5.1 Run lint, format, typecheck, all tests with coverage, and synth without credentials. Verify: everything passes, coverage stays above 80%, and `infra/cdk.context.json` does not exist

## Workflow follow-up

- Archive the change inside the PR after CI passes.
- Don't switch to the sandbox or register the events URL without the owner's explicit approval.
