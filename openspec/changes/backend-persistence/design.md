# Design

## Context

`apps/backend` has the domain, the use cases and five ports, all tested with mocks. The data model is fixed in `docs/architecture.md` section 5. TypeORM 1.0 has been stable since May 2026; this change uses 1.1.3. Its docs confirm `DataSource`, `EntitySchema`, migrations passed as classes, and `dataSource.transaction(cb)`. They do not show `runMigrations()`, `manager.query()` or the postgres `url` option, so the first task verifies them against the installed package before anything depends on them.

Local PostgreSQL 18 runs from `docker-compose.yml`. CI has no database yet.

## Goals / Non-Goals

**Goals:**

- Every adapter method is exercised against a real PostgreSQL in local runs and in CI, and counts toward coverage.
- The two atomic operations are safe under concurrency without application-level locks.

**Non-Goals:**

- Repository caching, read replicas, RDS Proxy.
- A seeding CLI or fixtures for manual QA; the seed migration is the only seed.

## Decisions

**`EntitySchema`, not decorators.** Products, customers and deliveries are declared with `new EntitySchema<DomainType>()` in `infrastructure/persistence/typeorm/schemas.ts`, mapping camelCase properties to snake_case columns, so reads return domain objects with no mapper. Transactions are read with raw SQL (they need a join for `deliveryId`) and mapped by one `toTransaction` function. This keeps `experimentalDecorators` out of the backend's tsconfig until NestJS needs it, and keeps domain types free of ORM concerns. _Alternative:_ decorator classes, rejected because they would couple row shape to class shape.

**Hand-written SQL migrations.** Migration classes implement `MigrationInterface` with `queryRunner.query(sql)` in `up` and `down`, and are listed as classes in the `DataSource` `migrations` option. `synchronize` stays `false`. `migrationsTransactionMode: 'each'`. Applied with `dataSource.runMigrations()`, so the Lambda can run them at deploy time without the TypeORM CLI or `ts-node`. Two migrations:

1. `CreateSchema`: the four tables with `uuid` primary keys defaulting to `gen_random_uuid()`, `integer` money columns with `CHECK (… >= 0)`, `CHECK (stock >= 0)`, `UNIQUE (email)`, `UNIQUE (reference)`, `UNIQUE (idempotency_key)`, status `CHECK … IN (…)`, foreign keys, `created_at` / `updated_at timestamptz DEFAULT now()`, and a unique index on `deliveries.transaction_id` (one delivery per transaction).
2. `SeedProducts`: inserts three products with fixed UUIDs, English names and descriptions, prices between 89,900 and 349,900 COP, stock 5–12, and image paths like `/images/products/<slug>.webp` (the frontend change ships the files). `down` deletes those ids.

_Alternative:_ generated migrations from entity diffs, rejected because generated SQL for CHECK constraints and defaults is noisy and hard to review.

**`integer` for cents.** The maximum is 21,474,836.47 COP per value, far above any seeded price. `bigint` would make `pg` return strings and need parsing on every read, for no real benefit here.

**`createPending` in one SQL transaction with raw SQL.** Inside `dataSource.transaction(async (m) => …)`:

1. `INSERT INTO customers … ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, phone = EXCLUDED.phone RETURNING id`.
2. `UPDATE products SET stock = stock - $q WHERE id = $id AND stock >= $q RETURNING id`. Zero rows: a `SELECT 1` tells `ProductNotFound` from `InsufficientStock`.
3. `INSERT INTO transactions … RETURNING *`. A unique violation (`23505`) on `idempotency_key` means `IdempotencyKeyTaken`.
4. `INSERT INTO deliveries … RETURNING id`.

Expected failures throw a small internal `Rollback` carrying the domain error, so the transaction rolls back. The adapter catches it and returns `err(error)`; anything else rethrows. _Alternative:_ the repository API with `save()`, rejected because the conditional stock update and the upsert are clearer and safer as SQL.

**`applyResolution` is at-most-once, and returns the stored transaction.** Inside one SQL transaction: `UPDATE transactions SET status = $s, gateway_transaction_id = $g, updated_at = now() WHERE id = $id AND status = 'PENDING' RETURNING …`. Only if a row was updated does it apply effects: `UPDATE deliveries SET status …` and, when `stockToRelease > 0`, `UPDATE products SET stock = stock + $n`. It then returns the stored transaction (`findById` inside the same transaction). The guard on `status = 'PENDING'` makes concurrent polls safe without locks: the second `UPDATE` matches zero rows.

This changes the port from `Promise<void>` to `Promise<Transaction>`. `CreateAndPayTransaction` and `SyncTransactionStatus` return what it gives back instead of their own computed copy, so a request that lost the race returns the winner's state. Their unit tests are updated to match. This is the only change to the domain and application layers.

**Reads.** `findById` / `findByIdempotencyKey` for transactions use one SQL query joining `deliveries` for `deliveryId`. Products, customers and deliveries use `getRepository(schema).findOneBy({ id })`. Lookups by id first check that the id is a valid UUID and return `null` otherwise, because PostgreSQL rejects malformed UUIDs with an error instead of returning no rows.

**Data source factory.** `createDataSource({ url, poolSize })` returns a configured, not yet initialized `DataSource` (`type: 'postgres'`, `url`, schemas, migrations, `extra: { max: poolSize }`, `synchronize: false`, `logging: false`). `backend-api` will call it with `DATABASE_URL` and `poolSize: 1` for Lambda.

**Test database.** Integration tests read `TEST_DATABASE_URL`, defaulting to `postgresql://app:app@localhost:5432/card_checkout_test`. A Jest `globalSetup` connects to the server's `postgres` database, creates the test database if it is missing, then drops and re-runs all migrations once. Each test file truncates `transactions`, `deliveries` and `customers` and re-runs the seed values for products in `beforeEach`, so tests stay independent. Backend Jest runs with `--runInBand`, because test files share one database. The unit suite runs in about a second, so this costs little. _Alternative:_ Testcontainers, rejected because it adds a dependency and Docker-in-CI setup when a CI service container does the same job.

**CI.** The `checks` job gets a `postgres:18-alpine` service with the local credentials, a `pg_isready` health check and port 5432, plus `TEST_DATABASE_URL` in the test step's env. If the database is unreachable, `globalSetup` throws, so the run fails instead of skipping.

**Coverage.** Adapters, mappers and migrations are covered by the integration tests. Only `*.port.ts` and `index.ts` stay excluded.

## Risks / Trade-offs

- [The TypeORM 1.x APIs not shown in the docs (`runMigrations`, `manager.query`, `url`) behave differently] → task 1.2 verifies them with a smoke test before any adapter is written; if one is missing, pause and update this design.
- [`--runInBand` slows the backend suite as it grows] → acceptable at this size; per-worker schemas are the upgrade path if it becomes slow.
- [Developers now need Docker running for `pnpm test`] → stated in the README; the failure message names the unreachable URL.
- [Seed migration runs in every environment, including the deployed one] → intended: the challenge requires a seeded database. Re-running is a no-op because migrations run once.
