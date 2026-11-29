# Tasks

## 1. Backend

- [x] 1.1 Return `totalInCents` from `GetProduct` through `calculateTotals`, in the contract, presenter and DTO. Tests: the catalog scenarios, and the route's body. Verify: the tests pass.
- [x] 1.2 In `CreateAndPayTransaction`, look the key up again when recording fails with `InsufficientStock`. Tests: both new payments scenarios with mocked ports, and one against PostgreSQL with two concurrent purchases of the last unit and the same key. Verify: the tests pass, and the concurrent one fails without the change or is shown to be timing-dependent and forced with a lock.
- [x] 1.3 Add `getAcceptance` to the port and both adapters, pass the public key to the sandbox adapter, and use `getAcceptance` in the opt-in live test. Tests: every payment-gateway scenario, with fixtures invented on `example.com`. Verify: the tests pass.
- [x] 1.4 Add `GetAcceptance`, `GET /acceptance`, its contract and DTO, and the 502 mapping. Update the architecture (API table, errors, gateway integration and why the API makes this call). Tests: the http-api scenarios, including the seven documented routes. Verify: the tests pass.

## 2. Frontend groundwork

- [x] 2.1 Extend `mockApi` (method, requests received, held replies) and `renderApp` (`advanceTimers`). Tests: the existing suite, unchanged. Verify: all existing tests pass.
- [x] 2.2 Add `Checkbox` to the design system. Tests: its scenarios, axe, and the 44 px target class. Verify: the tests pass.
- [x] 2.3 Add `attempt` and `transactionId` to the slice, with their reducers, and move storage to v2. Update the architecture's state section. Tests: each reducer, both new storage scenarios, and that another product keeps the attempt. Verify: the tests pass.
- [ ] 2.4 Write `createTransaction` with its result union and 20 s timeout. Tests: every row of the design's table, the timeout, an answer without a valid id, and that results and the console hold no token. Verify: the tests pass.

## 3. Summary and payment

- [ ] 3.1 Pass the product through the outlet context in place of `soldOut`. Build the summary on the Backdrop: amounts, card, delivery, closing. Tests: its two scenarios, and the existing guard and sold-out tests. Verify: the tests pass.
- [ ] 3.2 Load the acceptance documents and gate Pay on both checkboxes. Tests: the four acceptance scenarios and axe. Verify: the tests pass.
- [ ] 3.3 Send the payment: save the key first, block leaving, and open the status on `recorded`. Register a minimal `/transactions/:id` route. Tests: the request, double press, Escape and Back, and recorded scenarios. Verify: the tests pass.
- [ ] 3.4 Handle `unknown`, `sold-out`, `unavailable` and `invalid`, and the form's message for an unconfirmed payment. Tests: the retry, refresh, timeout and rejection scenarios, and both checkout ones. Verify: the tests pass.
- [ ] 3.5 Extend the leak test through Pay. Verify: it passes, and fails when the token is dispatched on purpose.

## 4. Status and return

- [ ] 4.1 Build the status page with `getTransaction` and `useTransactionPolling`. Update the architecture's routes and polling sections. Tests: the following and failure scenarios with fake timers. Verify: the tests pass.
- [ ] 4.2 Show each final status, Try again, and clear the saved details on approval. Tests: its scenarios, axe per status, and a new key after a decline. Verify: the tests pass.
- [ ] 4.3 Invalidate the products after recording and on the final status. Tests: both stock scenarios. Verify: the tests pass.

## 5. Integration checks

- [ ] 5.1 Run the whole suite with coverage (backend against PostgreSQL), lint, format, typecheck, the frontend build and synth. Delete `infra/cdk.context.json` if synth writes it, because it holds the AWS account id. Verify: all pass, coverage stays above 80% and the tree is clean.
- [ ] 5.2 Run the app against the local API in fake mode at 320, 375 and 1024 px: buy with 4242 (approved), 1111 (declined, then try again) and another card (error); check the stock before and after each; refresh while paying and while pending; Back and Escape while paying; stop the API and pay, then start it and pay again. Verify: each behaves as the spec says, the database has one transaction per purchase, the only console errors are the missing favicon and the failures caused on purpose, and nothing scrolls horizontally.
- [ ] 5.3 Update the README with the purchase flow, the test cards and `GET /acceptance`. Search the diff for the gateway company's name, also in decoded base64, and for secrets, with a control that proves the search works. Verify: no matches.

## Workflow follow-up

- With sandbox keys: run the opt-in live test and buy once from the browser. It needs the user's keys, so it doesn't block this change.
- Archive the change inside the PR after CI passes. Merge only when the user asks.
