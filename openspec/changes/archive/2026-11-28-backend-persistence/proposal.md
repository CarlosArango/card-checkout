# Proposal

## Why

The backend core defines what must be stored and which steps must be atomic, but nothing persists yet. The challenge requires a database seeded with products, and the API change needs real repositories. The atomic steps (stock reservation, applying a final status) are where concurrency bugs live, so they must be proven against a real PostgreSQL, not mocks.

## What Changes

- TypeORM 1.1.3 + `pg` 8.23.1 in `apps/backend`, with a `createDataSource({ url, poolSize })` factory (no NestJS module yet).
- Hand-written migrations for the four tables in `docs/architecture.md` (constraints included), plus a seed migration that inserts the test products.
- TypeORM adapters implementing `ProductRepository`, `CustomerRepository`, `DeliveryRepository` and `TransactionRepository`, including atomic `createPending` and `applyResolution`.
- Applying a resolution becomes at-most-once: a second attempt to finalize an already-final transaction changes nothing, so concurrent polls cannot release stock twice.
- Integration tests for every adapter against a dedicated local test database; CI gets a PostgreSQL service so the same tests run there.

**Out of scope:** NestJS wiring and HTTP, the gateway adapter, Lambda connection handling beyond the pool size option, product images themselves (seed rows only reference image paths), and any endpoint to create products.

## Capabilities

### New Capabilities

- `data-store`: the database schema and its constraints, how it is created and evolved (migrations), and the seeded catalog.

### Modified Capabilities

- `transaction-lifecycle`: adds that a resolution is applied at most once, even under concurrent requests.
- `quality-gates`: adds that tests needing a database run against PostgreSQL in CI.
- `local-dev-environment`: adds a separate test database so running the tests never touches development data.

## Impact

- `apps/backend`: new `src/infrastructure/persistence/typeorm/` (data source, schemas, migrations, repositories, tests).
- `TransactionRepository.applyResolution` now returns the stored transaction; `CreateAndPayTransaction` and `SyncTransactionStatus` return it, so a request that loses a race returns the winner's state.
- New catalog entries: `typeorm`, `pg`, `@types/pg`.
- `.github/workflows/ci.yml`: PostgreSQL service container and `TEST_DATABASE_URL` for tests.
- Running `pnpm test` locally now needs `docker compose up -d`; the README is updated.
