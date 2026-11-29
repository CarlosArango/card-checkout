# local-dev-environment Specification

## Purpose

Defines how a developer gets from a fresh clone to a working local setup: a pinned toolchain, a one-command install, a local PostgreSQL and an environment template that never contains secrets.

## Requirements

### Requirement: Toolchain versions are pinned

The repository SHALL declare the exact pnpm version and the supported Node major version, so every developer and CI use the same toolchain.

#### Scenario: Wrong package manager version

- **WHEN** a developer runs pnpm at the repo root with a pnpm version other than the declared one
- **THEN** pnpm switches to the declared version before running the command

#### Scenario: Node version file

- **WHEN** a developer runs `nvm use` (or an equivalent version manager) at the repo root
- **THEN** the declared Node major version is selected

### Requirement: Dependency versions are pinned in one place

Shared dependency versions SHALL be declared once, as exact versions, in the workspace catalog, and workspace packages SHALL reference the catalog instead of declaring their own version ranges.

#### Scenario: Package references a shared dependency

- **WHEN** a workspace package depends on a dependency listed in the catalog
- **THEN** its manifest references the catalog entry and resolves to the catalog's exact version

### Requirement: One-command install

A developer SHALL be able to install all workspace dependencies with a single command from the repo root.

#### Scenario: Fresh clone install

- **WHEN** a developer runs `pnpm install` at the root of a fresh clone with the pinned toolchain
- **THEN** all workspace packages' dependencies are installed and the lockfile is unchanged

### Requirement: Local PostgreSQL on demand

The repository SHALL provide a local PostgreSQL that starts with one command, keeps its data across restarts and is reachable with the connection string shown in the environment template.

#### Scenario: Start the database

- **WHEN** a developer runs `docker compose up -d` at the repo root
- **THEN** a PostgreSQL server becomes healthy and accepts connections at the `DATABASE_URL` given in `.env.example`

#### Scenario: Data survives restart

- **WHEN** the database container is stopped and started again
- **THEN** previously created data is still present

### Requirement: Environment template without secrets

The repository SHALL include an environment template listing every variable the apps read, using generic names, with empty values for keys and secrets, and SHALL never track real environment files.

#### Scenario: Template contents

- **WHEN** a developer opens `.env.example`
- **THEN** it lists every backend and frontend variable from `docs/architecture.md`, and every key or secret variable has an empty value

#### Scenario: Real env file is ignored

- **WHEN** a developer creates `.env` or `.env.local` at any level of the repo
- **THEN** git does not track it

### Requirement: Tests use a separate database

Tests that need a database SHALL use a dedicated test database, created automatically if missing, on the local PostgreSQL, and SHALL never read or write the development database.

#### Scenario: Running tests locally

- **WHEN** a developer runs the tests with the local PostgreSQL running
- **THEN** the tests run against the test database and the development database is unchanged

#### Scenario: Local PostgreSQL not running

- **WHEN** a developer runs the tests without the local PostgreSQL running
- **THEN** the tests fail with an error saying the database is unreachable

### Requirement: API runs locally

A developer SHALL be able to apply the migrations to the development database and run the API locally with documented commands, using the values from `.env`.

#### Scenario: Fresh development database

- **WHEN** a developer runs the migrate command against an empty development database
- **THEN** the schema and seeded products are created

#### Scenario: Running the API

- **WHEN** a developer starts the API locally after migrating
- **THEN** `GET /api/v1/products` returns the seeded products and `/api/docs` shows the API documentation

### Requirement: Frontend runs locally

`pnpm --filter @card-checkout/frontend dev` SHALL serve the frontend with hot reload at `http://localhost:5173`, which matches the default `CORS_ORIGIN`. `build` SHALL produce a static bundle in `apps/frontend/dist`.

The frontend SHALL read the API base URL from `VITE_API_URL` in the repository root `.env`, and `.env.example` SHALL set it to the local API (`http://localhost:3000/api/v1`). The dev server and the build SHALL stop with an error naming `VITE_API_URL` when it is missing or empty.

#### Scenario: Dev server

- **WHEN** a developer runs the frontend `dev` script after `pnpm install`
- **THEN** the app is served at `http://localhost:5173`

#### Scenario: Production build

- **WHEN** the frontend `build` script runs
- **THEN** it exits 0 and writes `index.html` and hashed assets to `apps/frontend/dist`

#### Scenario: API URL from the root env file

- **WHEN** the root `.env` was copied from `.env.example` and the frontend loads the store
- **THEN** it requests the products from `http://localhost:3000/api/v1/products`

#### Scenario: Missing API URL

- **WHEN** the frontend build runs with `VITE_API_URL` unset
- **THEN** it fails with an error that names `VITE_API_URL`

### Requirement: The frontend's payment gateway mode is explicit

The frontend SHALL read `VITE_PAYMENT_GATEWAY` from the root `.env`: `fake` (the default, needing no keys) or `sandbox`. The dev server and the build SHALL stop with an error naming the variable when the mode is unknown or, in `sandbox` mode, when `VITE_PAYMENT_API_URL` is not an `https` URL on a `sandbox.*` host or `VITE_PAYMENT_PUBLIC_KEY` does not start with `pub_test_`. Errors SHALL NOT include the values.

#### Scenario: Default

- **WHEN** the mode is unset or empty
- **THEN** the app uses the fake tokenizer and needs no gateway variables

#### Scenario: Production values

- **WHEN** the mode is `sandbox` and the URL host starts with `production.` or the key starts with `pub_prod_`
- **THEN** the build fails with an error that names the variable and not its value

#### Scenario: Unknown mode

- **WHEN** the mode is `live`
- **THEN** the build fails with an error that names `VITE_PAYMENT_GATEWAY`
