# Tasks

## 1. Backend package

- [x] 1.1 Add `@types/jest` 30.0.0 and `@types/node` 26.6.11 to the catalog and create `apps/backend` (`@card-checkout/backend`, private, CommonJS, `typecheck` and `test` scripts, `tsconfig.json` extending the base, `jest.config.mjs` extending the root base with ts-jest and port/index files excluded from coverage); verify `pnpm install`, `pnpm typecheck` and `pnpm lint` pass and `pnpm test` runs the package

## 2. Shared kernel

- [x] 2.1 Implement `src/shared/result.ts` (`ok`, `err`, `map`, `flatMap`, `mapErr`, `isOk`, `isErr`) with unit tests for both tracks of every function; verify the file reaches 100% coverage
- [x] 2.2 Implement `src/shared/errors.ts` (`DomainError` union and constructor functions for each variant) with a test asserting each constructor's `type` tag; verify `pnpm typecheck` passes

## 3. Domain

- [x] 3.1 Add product, customer and delivery types and their repository ports in `src/domain/{product,customer,delivery}/`; verify `pnpm typecheck` passes
- [x] 3.2 Implement `calculateTotals` in `src/domain/transaction/` with tests for the spec's 1-unit example and for quantity 2; verify the tests pass
- [x] 3.3 Implement the transaction type and `resolveTransaction` with tests for every scenario in `transaction-lifecycle` "Allowed status transitions" and both effects requirements (assigned delivery and no release on approval; cancelled delivery and release of the quantity on decline and on error); verify the tests pass
- [x] 3.4 Add the transaction repository port and the payment-gateway port (`charge`, `getStatus`) in `src/domain/transaction/` and `src/domain/payment/`; verify `pnpm typecheck` passes

## 4. Use cases

- [x] 4.1 Add a test helper that builds `jest.Mocked` ports and sample entities; implement `ListProducts` and `GetProduct` with tests for every `catalog` scenario; verify the tests pass
- [x] 4.2 Implement `GetCustomer` and `GetDelivery` with tests for every `customer-delivery-lookup` scenario; verify the tests pass
- [x] 4.3 Implement `CreateAndPayTransaction` with tests for every `payments` scenario: totals, stock reservation errors with no gateway call, returning customer, repeated key, concurrent duplicate, a single charge with reference and total, each gateway outcome, gateway failure returning an ERROR transaction, and no card token in the recorded draft; verify the tests pass
- [ ] 4.4 Implement `SyncTransactionStatus` with tests for every "Get a transaction, syncing it if pending" scenario; verify the tests pass

## 5. Docs and gates

- [ ] 5.1 Update `docs/architecture.md`: add `CustomerNotFound` / `DeliveryNotFound` (404), describe gateway failure as an ERROR transaction at charge and as staying pending during sync, list the six use cases, and add timeout reconciliation to future improvements; verify `pnpm format:check` passes
- [ ] 5.2 Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck` and `pnpm test` at the root; verify all pass and backend coverage is at least 80% on all four metrics

## Workflow follow-up

- Open the PR from `feat/backend-domain` to `main` and squash-merge after CI is green.
- Archive the change with `/openspec-archive-change` so the four capabilities move to `openspec/specs/`.
