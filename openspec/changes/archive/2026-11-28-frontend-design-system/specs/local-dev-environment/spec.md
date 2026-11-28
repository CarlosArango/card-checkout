# Spec Delta

## ADDED Requirements

### Requirement: Frontend runs locally

`pnpm --filter @card-checkout/frontend dev` SHALL serve the frontend with hot reload at `http://localhost:5173`, which matches the default `CORS_ORIGIN`. `build` SHALL produce a static bundle in `apps/frontend/dist`.

#### Scenario: Dev server

- **WHEN** a developer runs the frontend `dev` script after `pnpm install`
- **THEN** the app is served at `http://localhost:5173`

#### Scenario: Production build

- **WHEN** the frontend `build` script runs
- **THEN** it exits 0 and writes `index.html` and hashed assets to `apps/frontend/dist`
