# Spec Delta

## MODIFIED Requirements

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
