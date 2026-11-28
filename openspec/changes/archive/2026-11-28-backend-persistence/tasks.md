# Tasks

## 1. Dependencies and data source

- [x] 1.1 Add `typeorm` 1.1.3, `pg` 8.23.1 and `@types/pg` 8.23.1 to the catalog and `apps/backend`; verify `pnpm install` succeeds and `pnpm typecheck` passes
- [x] 1.2 Add `createDataSource({ url, poolSize })` and a Jest `globalSetup` that creates the test database if missing (failing with a message naming the unreachable URL); verify with a smoke test that initializes the data source and runs `manager.query('SELECT 1')`, and that `runMigrations()` exists on the installed `DataSource`
- [x] 1.3 Switch the backend test script to `jest --runInBand` and verify `pnpm test` runs unit and database tests together

## 2. Migrations and seed

- [x] 2.1 Write the `CreateSchema` migration (tables, CHECKs, uniques, foreign keys, defaults) and verify with tests: empty database gets four tables, a second run executes nothing, revert undoes it, and negative stock, duplicate idempotency key and unknown status are rejected
- [x] 2.2 Verify with a test that the transactions table has card brand and last-four columns and no column for card number, CVC or token
- [x] 2.3 Write the `SeedProducts` migration and verify with a test that a fresh database lists the seeded products with positive price and stock

## 3. Read repositories

- [x] 3.1 Add `EntitySchema`s for products, customers and deliveries, and a row mapper for transactions
- [x] 3.2 Implement the TypeORM product, customer and delivery repositories; verify with tests for found, not found and malformed id
- [x] 3.3 Implement `findById` and `findByIdempotencyKey` for transactions (with `deliveryId` from the join); verify with tests for found and not found

## 4. createPending

- [x] 4.1 Implement `createPending` in one SQL transaction; verify with tests that it reserves stock, upserts the customer by email, creates the delivery, and returns ProductNotFound, InsufficientStock or IdempotencyKeyTaken with nothing written
- [x] 4.2 Verify with a test that two concurrent `createPending` calls for the last unit leave stock at zero and exactly one transaction

## 5. applyResolution

- [x] 5.1 Change `applyResolution` to return the stored transaction; update `CreateAndPayTransaction`, `SyncTransactionStatus`, the fakes and their unit tests, and verify they pass
- [x] 5.2 Implement `applyResolution` guarded by `status = 'PENDING'`; verify with tests for APPROVED (delivery assigned, stock unchanged), DECLINED/ERROR (delivery cancelled, stock released), PENDING (gateway id only) and a late DECLINED on an APPROVED transaction (nothing changes)
- [x] 5.3 Verify with a test that two concurrent final resolutions for the same transaction apply exactly once

## 6. CI and docs

- [x] 6.1 Add a `postgres:18-alpine` service and `TEST_DATABASE_URL` to `ci.yml`; verify the CI run on the PR passes with the database tests executed
- [x] 6.2 Add `TEST_DATABASE_URL` to `.env.example` and update the README (tests need `docker compose up -d`); update `docs/architecture.md` with the `applyResolution` return value; verify the documented commands run as written

## 7. Gates

- [x] 7.1 Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck` and `pnpm test` and verify all pass with coverage above 80%

## Workflow follow-up

- Push the branch and open the PR.
- Archive the change inside the PR before merging.
- Squash merge.
