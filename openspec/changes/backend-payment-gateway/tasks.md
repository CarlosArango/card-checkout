# Tasks

## 1. Facts and config

- [x] 1.1 Read the gateway's current public API docs and record in `design.md`: the sandbox base URL and host, the test key prefixes, the create-transaction endpoint with its body fields and response, the status endpoint with its auth, the status values, and whether the backend needs the public key. Never write the company's name. Verify: the design's "Endpoints and payloads" section lists each fact with the doc page it came from (URL kept out of the repo if it names the company).
- [x] 1.2 Extend `loadConfig` with `paymentGateway` (`PAYMENT_GATEWAY` defaulting to `fake`; with `sandbox`: required keys, an `https` URL on the sandbox host, test key prefixes), and add `PAYMENT_GATEWAY=fake` to `.env.example`. Tests: one per scenario of "The gateway adapter is chosen at startup" and "Only sandbox credentials are accepted". Verify: the tests pass.

## 2. Adapter

- [x] 2.1 Write `integritySignature` and `SandboxPaymentGateway.charge` with an injectable `fetch`, the 10 s timeout and the body guard. Tests: the "Signature", "Request", "Accepted charge", "Rejected request", "Unreachable gateway" and "Unexpected body" scenarios, plus a check that no error reason contains the token, the keys or the secret. Verify: the tests pass.
- [x] 2.2 Write `getStatus` and the shared status mapping. Tests: the "Approved", "Voided" and "Unknown status" scenarios, plus the status read failures. Verify: the tests pass.
- [x] 2.3 Bind `PAYMENT_GATEWAY` in `app.module.ts` from the config. Tests: the "Default" and "Sandbox selected" scenarios (the module resolves the fake or the sandbox adapter). Verify: the tests pass, and the existing end-to-end purchase tests still pass with the fake.

## 3. Live test and docs

- [x] 3.1 Add the opt-in live sandbox test: acceptance tokens, tokenizing the approved and declined test cards, charge, then poll the status. Tests: the "Skipped by default" scenario runs in CI. Verify: `pnpm test` skips it without the switch. Running it with real keys stays a manual step for the user once the keys are in `.env`.
- [x] 3.2 Update `docs/architecture.md` (gateway section: adapter selection, the sandbox guard, the status mapping; roadmap item 5) and the README (variables, switching to `sandbox`, running the live test). Verify: the docs match the code.
- [x] 3.3 Run format check, lint, typecheck, and tests with coverage over 80% in both packages. Verify: all pass.

## Workflow follow-up

- Push `feat/backend-payment-gateway`, open the PR, and archive the change in the PR after CI passes; merge only when asked.
- Once the user adds sandbox keys to `.env`: run the live test, and if a field turns out different, fix it in a follow-up commit on this branch or a small follow-up PR.
