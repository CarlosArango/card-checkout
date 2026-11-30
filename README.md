# card-checkout

Mobile-first single-page app and API to buy a product paying by card through a payment gateway sandbox. No real money is charged.

| Live               | URL                                                   |
| ------------------ | ----------------------------------------------------- |
| Store              | <https://d1p1y4hxxvka0k.cloudfront.net>               |
| API docs (Swagger) | <https://d1p1y4hxxvka0k.cloudfront.net/api/docs>      |
| OpenAPI JSON       | <https://d1p1y4hxxvka0k.cloudfront.net/api/docs-json> |

**Contents:** [Architecture](#architecture) · [Database](#database) · [API](#api) · [Purchase flow](#purchase-flow) · [Security](#security) · [Run it locally](#run-it-locally) · [Tests and coverage](#tests-and-coverage) · [Deployment](#deployment)

## Architecture

```mermaid
flowchart TB
  browser["Browser<br/>React SPA"] -->|HTTPS| cdn[CloudFront]
  cdn -->|static files| s3["S3<br/>frontend build"]
  cdn -->|"/api/*"| gw["API Gateway<br/>HTTP API"]
  gw --> api["Lambda<br/>NestJS API"]
  api --> db[("RDS<br/>PostgreSQL")]
  api -->|through a NAT instance| pay["Payment gateway<br/>sandbox"]
  browser -->|card to token| pay
  pay -.->|payment events| cdn
```

| Layer          | Technology                                                         |
| -------------- | ------------------------------------------------------------------ |
| Frontend       | React, Redux Toolkit (RTK Query), React Router, Tailwind CSS, Vite |
| Backend        | NestJS, TypeORM, class-validator, Swagger                          |
| Database       | PostgreSQL                                                         |
| Infrastructure | AWS CDK: CloudFront, S3, API Gateway, Lambda, RDS                  |
| Tests          | Jest, Testing Library, jest-axe, supertest                         |
| Monorepo       | TypeScript, pnpm workspaces, GitHub Actions                        |

### Backend: hexagonal architecture and Railway Oriented Programming

```mermaid
flowchart LR
  http["HTTP adapter<br/>controllers, DTOs"] --> uc["Application<br/>use cases"]
  uc --> dom["Domain<br/>entities, rules, ports"]
  orm["PostgreSQL adapter<br/>TypeORM repositories"] -.->|implements ports| dom
  pay["Gateway adapters<br/>fake, sandbox"] -.->|implements ports| dom
```

- The domain and the use cases don't know HTTP, the database or the gateway: they depend on ports, and the adapters implement them.
- Controllers only map HTTP. Business logic lives in the use cases and entities.
- Expected failures are values: use cases return a `Result`, and the HTTP adapter turns each error into a status code.

### Frontend

- `pages/` owns each screen with its components, hooks and endpoints. A page never imports from another page.
- RTK Query holds what comes from the API. `state/checkout` is the only client slice, saved in `localStorage` so progress survives a refresh.
- `design-system/` has the tokens and accessible components, and doesn't know Redux.
- `domain/` has pure functions (money, card checks, stock), and `infrastructure/` the API client, storage and card tokenizers.

### Repository

```
apps/backend/    NestJS API: domain, application, infrastructure
apps/frontend/   React SPA: app, domain, infrastructure, state, design-system, pages
packages/        types shared by the API and the SPA
infra/           AWS CDK stacks
docs/            architecture and deployment guide
openspec/        specs and the history of every change
```

Every decision and its reasons: [docs/architecture.md](docs/architecture.md). Specs and changes are managed with [OpenSpec](https://github.com/Fission-AI/OpenSpec) under [`openspec/`](openspec/).

## Database

PostgreSQL, created by the migrations in [`apps/backend/src/infrastructure/persistence/typeorm/migrations`](apps/backend/src/infrastructure/persistence/typeorm/migrations). Money is integer cents (COP).

```mermaid
erDiagram
  products ||--o{ transactions : "is bought in"
  customers ||--o{ transactions : makes
  customers ||--o{ deliveries : receives
  transactions ||--o| deliveries : "is delivered by"

  products {
    uuid id PK
    text name
    text description
    integer price_in_cents
    integer stock
    text image_url
    timestamptz created_at
    timestamptz updated_at
  }
  customers {
    uuid id PK
    text email UK
    text full_name
    text phone
    timestamptz created_at
    timestamptz updated_at
  }
  transactions {
    uuid id PK
    text reference UK
    text idempotency_key UK
    uuid product_id FK
    uuid customer_id FK
    integer quantity
    integer amount_in_cents
    integer base_fee_in_cents
    integer delivery_fee_in_cents
    integer total_in_cents
    text status
    text gateway_transaction_id "nullable"
    text card_brand
    text card_last4
    timestamptz created_at
    timestamptz updated_at
  }
  deliveries {
    uuid id PK
    uuid transaction_id FK, UK
    uuid customer_id FK
    text recipient_name
    text phone
    text address
    text city
    text region
    text postal_code
    text status
    timestamptz created_at
    timestamptz updated_at
  }
```

The database enforces:

- **Required values:** every column except `transactions.gateway_transaction_id`.
- **Unique values:** `customers.email`, `transactions.reference`, `transactions.idempotency_key` and `deliveries.transaction_id`, so a transaction has at most one delivery.
- **Amounts:** prices, amounts, fees, totals and stock can't be negative, and `quantity` is above zero.
- **Transaction status:** `PENDING`, `APPROVED`, `DECLINED` or `ERROR`.
- **Delivery status:** `PENDING`, `ASSIGNED` or `CANCELLED`.
- **Card:** `card_last4` is exactly four digits. The card number, CVC and card token have no column.

## API

**Interactive docs:** <https://d1p1y4hxxvka0k.cloudfront.net/api/docs>. To use Postman, choose **Import** and paste `https://d1p1y4hxxvka0k.cloudfront.net/api/docs-json`: it creates a collection with every endpoint.

All paths start with `/api/v1`.

| Method | Path                | What it does                                                       | Errors        |
| ------ | ------------------- | ------------------------------------------------------------------ | ------------- |
| GET    | `/products`         | Lists the products with their stock                                |               |
| GET    | `/products/:id`     | A product with its stock and fees                                  | 400, 404      |
| POST   | `/transactions`     | Creates the purchase, reserves the stock and charges the card      | 400, 404, 409 |
| GET    | `/transactions/:id` | A transaction; while pending, asks the gateway for its result      | 400, 404      |
| GET    | `/customers/:id`    | A customer                                                         | 400, 404      |
| GET    | `/deliveries/:id`   | A delivery                                                         | 400, 404      |
| GET    | `/acceptance`       | The documents the customer accepts before paying                   | 502           |
| GET    | `/tokenization-key` | The gateway's public key, with which the browser encrypts the card | 502           |
| POST   | `/payment-events`   | Receives the gateway's payment events                              | 400, 401, 502 |

`POST /transactions` needs an `Idempotency-Key` header: repeating a request with the same key returns the same transaction. A declined payment answers 201 with its status, not an error.

| Error | Meaning                                                 |
| ----- | ------------------------------------------------------- |
| 400   | Invalid or unknown fields                               |
| 401   | The payment event is not genuine                        |
| 404   | Not found                                               |
| 409   | Not enough stock, or a status change that isn't allowed |
| 502   | The payment gateway failed                              |

## Purchase flow

1. **Product** (`/products/:id`): Pay with credit card opens the checkout over the page.
2. **Card and delivery** (`/products/:id/checkout`): the browser turns the card into a token. The number and CVC never reach this API, Redux or storage.
3. **Summary** (`/products/:id/checkout/summary`): the amounts, as the API calculates them, and the two documents to accept. Their links and tokens come from `GET /api/v1/acceptance`, because the gateway doesn't let a browser ask for them.
4. **Status** (`/transactions/:id`): follows the payment until it is final.
5. **Back to the product**, with its updated stock, by itself 10 seconds after the result.

Each payment's `Idempotency-Key` is saved before sending it, and used again until the API answers, even after a refresh. So paying again after a lost connection never charges twice.

## Security

- **Card data:** the browser exchanges the card for a token. The card number and CVC never reach this API, Redux or storage. The token only passes through the API to the gateway, and is never stored, logged or returned.
- **Amounts:** prices, fees and totals are computed only in the backend, in integer cents.
- **Sandbox only:** the API refuses production keys and any gateway URL that isn't a sandbox.
- **Payment events:** each one is verified, and its result is read back from the gateway before recording it.
- **Transport and headers:** HTTPS with HSTS, a Content Security Policy, `X-Frame-Options: DENY` and `nosniff`, requests validated against an allow-list of fields, and rate limiting in API Gateway.
- **Secrets:** in SSM Parameter Store and Secrets Manager. Deploys use OIDC, with no stored AWS keys.

## Run it locally

### Setup

**Prerequisites:** Node 26 (see `.nvmrc`), pnpm (any version; it switches to the one pinned in `package.json`), Docker.

```bash
nvm use
pnpm install
cp .env.example .env
docker compose up -d
```

`docker compose up -d` starts PostgreSQL on `localhost:5432` with the `DATABASE_URL` from `.env.example`. Stop it with `docker compose down` (data is kept in a named volume).

Backend tests need that PostgreSQL running. They use a separate `card_checkout_test` database (`TEST_DATABASE_URL`), created and migrated from scratch on every run, so development data is never touched. The name must end in `_test`, or the tests refuse to start.

### Run the API

```bash
pnpm --filter @card-checkout/backend build
pnpm --filter @card-checkout/backend migrate   # applies migrations and the product seed to DATABASE_URL
pnpm --filter @card-checkout/backend start     # or `dev` to rebuild and restart on change
```

The API listens on `PORT` (3000 by default) under `/api/v1`, with interactive docs at [`/api/docs`](http://localhost:3000/api/docs) and the OpenAPI JSON at `/api/docs-json`. It reads `.env` from the repository root and refuses to start if `DATABASE_URL`, `BASE_FEE_IN_CENTS` or `DELIVERY_FEE_IN_CENTS` is missing or invalid. `CORS_ORIGIN` is optional: set it to the frontend origin when the frontend runs on another origin (locally, `http://localhost:5173`); unset, the API sends no CORS headers.

`PAYMENT_GATEWAY` picks the payment gateway: `fake` (the default) or `sandbox`.

**`fake`** needs no keys and mirrors the sandbox test cards. It reads the card's last four digits from a card token shaped `tok_fake_<last4>_<anything>`:

| Last four | Final status |
| --------- | ------------ |
| `4242`    | `APPROVED`   |
| `1111`    | `DECLINED`   |
| any other | `ERROR`      |

A purchase answers `PENDING` first, and its first `GET /api/v1/transactions/:id` returns the final status. A token in any other format ends the purchase as `ERROR`.

**`sandbox`** charges the payment gateway's sandbox. Put the sandbox's `PAYMENT_API_URL`, `PAYMENT_PUBLIC_KEY`, `PAYMENT_PRIVATE_KEY`, `PAYMENT_INTEGRITY_SECRET` and `PAYMENT_EVENTS_SECRET` in the root `.env`. The API refuses to start with production keys (only `pub_test_`, `prv_test_`, `test_integrity_` and `test_events_` ones) or a URL that isn't a `sandbox.*` host. To check the keys end to end, charging the sandbox's approved and declined test cards:

```bash
pnpm --filter @card-checkout/backend test:sandbox
```

In `sandbox` mode the gateway also reports each payment's result to `POST /api/v1/payment-events`, so a payment is recorded even if the customer closes the browser. The deployed site has already received a real sandbox event. The API checks that the event is genuine and reads the transaction back before recording anything. Current limits:

- The gateway can't reach `localhost`, so events only arrive at a deployed site.
- A charge whose result is unclear (a timeout, for example) stays `PENDING` until its event arrives. If none ever does, it keeps its unit of stock until someone fixes it by hand.

### Run the frontend

```bash
pnpm --filter @card-checkout/frontend dev       # http://localhost:5173
pnpm --filter @card-checkout/frontend build     # writes apps/frontend/dist
```

`VITE_PAYMENT_GATEWAY` picks how the browser turns the card into a token: `fake` (the default) needs no keys and no network, and `sandbox` encrypts the card and sends it to the payment gateway's sandbox. The key it encrypts with comes from `GET /api/v1/tokenization-key`, because the gateway doesn't let a browser read it. Set it to the same value as `PAYMENT_GATEWAY`: otherwise every purchase ends as `ERROR`. With `sandbox`, the build fails unless `VITE_PAYMENT_API_URL` is an `https` URL on a `sandbox.*` host and `VITE_PAYMENT_PUBLIC_KEY` starts with `pub_test_`.

The frontend reads `VITE_API_URL` from the repository root `.env` (copy it from `.env.example`: `http://localhost:3000/api/v1`) and the build fails without it. Start the API first: the store at `/` lists its products, and each one opens at `/products/:id`.

### Test cards

In `fake` mode, try these cards with any future expiry and any CVC:

| Card                  | Result                             |
| --------------------- | ---------------------------------- |
| `4242 4242 4242 4242` | Approved                           |
| `4111 1111 1111 1111` | Declined, and the stock comes back |
| `5555 5555 5555 4444` | Error, and the stock comes back    |

"Fill with test data" in the form fills the approved card and a delivery address in one click. It shows in both modes, because neither charges real money.

## Tests and coverage

### Coverage

Measured on 2026-11-30 with `pnpm test`. CI fails below 80% in any column.

| Package  | Tests | Statements | Branches | Functions | Lines  |
| -------- | ----- | ---------- | -------- | --------- | ------ |
| Backend  | 358   | 99.64%     | 93.44%   | 99.45%    | 100%   |
| Frontend | 368   | 99.6%      | 98.13%   | 96.51%    | 99.77% |
| Infra    | 36    | 100%       | 100%     | 100%      | 100%   |

The backend's two live sandbox tests are skipped: they need the sandbox keys (`test:sandbox`).

### Checks

The same commands run in CI on every pull request and push to `main`.

| Command                                       | What it checks                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------------------- |
| `pnpm format:check`                           | Prettier formatting (`pnpm format` fixes it)                                    |
| `pnpm lint`                                   | ESLint with type-aware typescript-eslint rules                                  |
| `pnpm typecheck`                              | `tsc --noEmit` in every package                                                 |
| `pnpm test`                                   | Jest in every package; fails below 80% lines, branches, functions or statements |
| `pnpm --filter @card-checkout/frontend build` | The frontend production build                                                   |
| `pnpm --filter @card-checkout/infra synth`    | The CDK templates and the Lambda bundles, with placeholder context              |

## Deployment

Deployed on AWS (`us-east-1`) with CDK. Every push to `main` that passes CI builds the frontend, runs the migrations and deploys. Setup, configuration and teardown: [docs/deployment.md](docs/deployment.md).
