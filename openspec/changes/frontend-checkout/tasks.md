# Tasks

## 1. Setup and gateway mode

- [x] 1.1 Add `jose` 6.2.18 to the catalog and the frontend dependencies, with a ts-jest smoke test in the `node` environment that encrypts and decrypts with a generated RSA key. Verify: the test passes and `pnpm install --frozen-lockfile` succeeds. If `jose` doesn't load under ts-jest, stop and ask.
- [x] 1.2 Write `paymentConfig` with a test per local-dev-environment scenario, including that errors never contain the values. Call it from `vite.config.ts`, define `__PAYMENT__`, declare it and set it in Jest. Add `VITE_PAYMENT_GATEWAY=fake` to `.env.example`, and document the mode in the README and in the architecture's variable list. Verify: the tests pass; `build` passes by default and fails naming the variable with `VITE_PAYMENT_GATEWAY=live`.
- [x] 1.3 In `deploy.yml`, build the frontend with `VITE_PAYMENT_GATEWAY` from the same expression as the API, `VITE_PAYMENT_API_URL` from the existing `PAYMENT_API_URL` secret (the one behind the CSP) and `VITE_PAYMENT_PUBLIC_KEY` from a new secret. Add an infra test that reads the workflow file and compares both expressions, and the new `PAYMENT_PUBLIC_KEY` secret to the README table. Verify: the infra tests pass.

## 2. Domain rules

- [x] 2.1 Write `luhn` and `detectBrand` in `src/domain/`, with tests for every brand range, its edges, and partial numbers. Verify: the tests pass.
- [x] 2.2 Write the expiry rules and the card number and expiry formatters, with tests for the current, previous and invalid months with a fixed clock, typing and pasting. Verify: the tests pass.
- [x] 2.3 Write the card and delivery validators in `pages/checkout/validation/`, with a test per accepted and rejected edge of each rule in the checkout spec. Verify: the tests pass, and each delivery limit equals the one in `create-transaction.dto.ts`.

## 3. Tokenization

- [x] 3.1 Write the fake tokenizer and the `TokenizeCard` types, with a test that the token matches the backend's pattern and that no request is made. Verify: the tests pass.
- [x] 3.2 Write the sandbox tokenizer, with a stubbed `fetch`, a generated key pair and invented fixtures: one test per card-tokenization scenario. Verify: the tests pass in the `node` environment.
- [x] 3.3 Write the selection by `__PAYMENT__` with the dynamic import, the tokenizer context, and the `renderApp` option. Update the architecture's gateway section (encrypted tokenization, both modes, acceptance tokens fetched at the summary). Verify: tests cover both modes and a failed import, and the default build's assets contain no `jose` code in the entry chunk.

## 4. State and persistence

- [x] 4.1 Write `checkoutSlice` and `checkoutStorage`, with tests for the reducers, corrupt JSON, an unknown version, wrong types, and storage that throws. Verify: the tests pass.
- [x] 4.2 Wire both into `makeStore`, with tests for preloading and for writing only when the slice changes; clear storage between tests in `setup.ts`, only where `localStorage` exists (some tests run in `node`). Update the architecture's state section (slice fields, where the token lives, no RTK Query for calls that carry the token). Verify: the tests pass.

## 5. Routes and form

- [x] 5.1 Add `CheckoutFlow`, the summary route with its guard and placeholder, and the sold-out redirect in `CheckoutPage` through `ProductPage`'s outlet context. Update the architecture's routes table. Tests: the sold-out scenario, the summary opened directly, and that a product becoming sold out doesn't close the summary. Verify: the tests pass.
- [x] 5.2 Build the form fields with formatting, the brand mark, installments, blur and change validation, and focus on the first invalid field. Tests: the checkout scenarios for fields, brand, formatting and errors, plus axe on the empty form and on the form with errors. Verify: the tests pass.
- [x] 5.3 Save and restore the details, and discard `submitted` when the product changes. Tests: the refresh and other-product scenarios. Verify: the tests pass.
- [x] 5.4 Submit: tokenize, store the token in `CheckoutFlow`, save the normalized details with `submitted`, and navigate. Tests: the scenarios for continue, Enter, double submit, closing while tokenizing, each failure message and the card-again message. Verify: the tests pass.
- [x] 5.5 Test that card data stays out: after a valid submit, check the store, every dispatched action, both storages and the history state for the number, CVC, expiry, holder and token; then Back and Forward. Verify: the test passes, and fails when the token is dispatched on purpose.

## 6. Integration checks

- [ ] 6.1 Run the whole suite with coverage, lint, format, typecheck, the frontend build and synth. Verify: all pass and coverage stays above 80%.
- [ ] 6.2 Run the app against the local API in fake mode at 320, 375 and 1024 px: fill in the form, refresh mid-form, continue, refresh on the summary, and go Back. Verify: each behaves as the spec says, with no console errors and no horizontal scroll.
- [ ] 6.3 Search the diff for the gateway company's name, also in decoded base64, and for secrets. Verify: no matches.

## Workflow follow-up

- With sandbox keys, check tokenization and CORS from the browser against the live sandbox. It needs the user's keys, so it doesn't block this change.
- Archive the change inside the PR after CI passes. Merge only when the user asks.
