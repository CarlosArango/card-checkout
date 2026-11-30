# Architecture and decisions

Source of truth for stack, structure and design decisions. Feature-level behavior lives in OpenSpec specs (`openspec/specs/`). When a change alters a decision here, update this file in the same PR.

---

## 1. Requirements

A mobile-first SPA to buy a product paying by card in a payment gateway **sandbox**, plus its API.

**5-step flow:** Product → Card/Delivery → Summary → Final status → Product (with updated stock).

**On "Pay":**

1. Create the transaction as PENDING in our API and get its number.
2. Charge through the gateway API.
3. With the result: update the transaction, assign the delivery and update stock.

**Mandatory:**

- React frontend with **Redux** (Flux architecture); transaction data stored safely in state or localStorage.
- Mobile first; minimum reference iPhone SE 2020 (375×667 CSS px).
- Progress survives a page refresh.
- **NestJS** (TypeScript) backend.
- Business logic outside controllers.
- API resources for **stock, transactions, customers and deliveries**, with different request types.
- Database seeded with products; no endpoint to create products.
- **Jest** tests with **coverage > 80%** in frontend and backend, results in the README.
- Deployed to the cloud (AWS).
- README with the data model and a Postman collection or public Swagger URL.

**Bonus:** OWASP, HTTPS and security headers · responsive and cross-browser · CSS · clean code · **hexagonal (ports & adapters)** · **Railway Oriented Programming (ROP)**.

**Repo constraints:**

- Public GitHub repository.
- **No gateway company name** anywhere: code, names, README, commits.
- **Progressive commits**, with feature branches and PRs.
- Gateway tests always run in **sandbox** mode.

---

## 2. Stack (versions checked on npm, 2026-11-28)

| Layer          | Choice                                                                                                                                                                                                                                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo       | **pnpm 12.23.0** workspaces + version catalog; no Turborepo or Nx                                                                                                                                                                                                                                                     |
| Language       | **TypeScript 6.0.3**. Not 7.x: `ts-jest` requires `<7`, `typescript-eslint` requires `<6.1`, `@nestjs/swagger` requires `^5.5 \|\| ^6`                                                                                                                                                                                |
| Runtime        | Node.js 26 LTS (26.13.x) locally and in CI; Lambda `nodejs24.x`, because `nodejs26.x` is still a public preview                                                                                                                                                                                                       |
| Frontend       | React 19.3.1, Vite 8.4.0, `@vitejs/plugin-react` 6.3.0, Tailwind 4.3.5 (`@tailwindcss/vite`), Redux Toolkit 2.15.0 (incl. RTK Query), react-redux 9.3.1, React Router 8.5.3                                                                                                                                           |
| Backend        | NestJS 12.6.3 (`core`, `common`, `platform-express`, `testing`; ESM-only, loaded from the CommonJS build through Node's `require(esm)`), `@nestjs/swagger` 12.1.3, class-validator 0.15.1, class-transformer 0.5.1, helmet 8.3.0; `@codegenie/serverless-express` 5.0.0 for the Lambda handler (added in `infra-cdk`) |
| Data           | PostgreSQL on RDS (`db.t4g.micro`) + TypeORM 1.1.3 + pg 8.23.1                                                                                                                                                                                                                                                        |
| Infrastructure | AWS CDK: `aws-cdk-lib` 2.278.0, `aws-cdk` 2.1149.0                                                                                                                                                                                                                                                                    |
| Tests          | Jest 30.5.2, ts-jest 29.4.15, jest-environment-jsdom 30.5.2, @testing-library/react 16.3.3, @testing-library/dom 10.4.2, @testing-library/jest-dom 8.0.0, @testing-library/user-event 14.6.13, jest-axe 11.0.0, supertest 7.3.2                                                                                       |
| Quality        | ESLint 10.16.0, typescript-eslint 8.74.0, Prettier 3.10.1                                                                                                                                                                                                                                                             |
| Specs          | OpenSpec 2.2.0 (`@fission-ai/openspec`)                                                                                                                                                                                                                                                                               |

**Deliberately left out (YAGNI):** `@nestjs/throttler` (API Gateway throttles globally; an in-memory limiter only covers one Lambda instance), `@nestjs/config` (a typed `loadConfig(env)` validates env vars at startup), `@nestjs/cli` (plain `tsc` + `node --watch`), TanStack Query, Zustand, React Compiler, MSW, eslint-plugin-boundaries, cva, tailwind-merge, Turborepo, Nx, Docker in production, Kubernetes, queues, scheduled jobs.

- Redux is required, and RTK Query already covers server cache.
- Pin exact versions in the pnpm catalog and commit the lockfile.
- React Router 8 is a recent major: read its current docs before writing routes.

---

## 3. Monorepo layout

```
/
├── package.json            "packageManager": "pnpm@12.23.0"; scripts pnpm -r test|lint|typecheck
├── pnpm-workspace.yaml     packages: apps/*, packages/*, infra; catalog with pinned versions
├── tsconfig.base.json
├── docker-compose.yml      local PostgreSQL only
├── .github/workflows/ci.yml
├── docs/architecture.md
├── openspec/               specs and changes
├── apps/
│   ├── frontend/
│   └── backend/
├── packages/
│   └── contracts/          API types ONLY (no logic, no dependencies)
└── infra/                  AWS CDK, one stack
```

- `contracts`: the backend implements them (`class CreateTransactionDto implements CreateTransactionRequest`) and the frontend uses them as RTK Query types. Imported with `import type`, so no build step.
- **Share nothing else.** Card validation lives only in the frontend; the domain lives only in the backend.

---

## 4. Frontend

### Structure (pages own their files)

```
src/
  app/                store.ts (makeStore), routes.tsx, AppLayout.tsx
  domain/             pure functions: cardFormat, detectBrand, expiry, luhn, money, stock, uuid
  infrastructure/
    api/baseApi.ts    createApi + fetchBaseQuery (base URL, 10 s timeout, tagTypes)
    api/createTransaction.ts  POST /transactions as plain fetch; its result is recorded, refused or unknown
    api/uiError.ts    toUiError: RTK Query error → UiError kind
    storage/          checkoutSlice persistence (versioned key, validated on read)
    payment-gateway/  card tokenizers (fake, sandbox), build-time mode check, TokenizerContext
  state/checkout/     checkoutSlice (the only client slice, persisted)
  design-system/
    tokens/tokens.css Tailwind @theme, a single layer of semantic tokens
    components/       Button, IconButton, Chip, Checkbox, Input, Field, Modal, Backdrop, Skeleton, Spinner, Alert, Badge, Price, ProductImage, CardBrandLogo
    hooks/            useFocusTrap, useDelayedFlag, useInertOutside
  pages/
    catalog/              CatalogPage (the store) + api.ts (listProducts) + tests
    product/              ProductPage + api.ts (getProduct) + tests
    checkout/             CheckoutFlow (holds the card token), CheckoutPage (modal) and SummaryPage (backdrop) + api.ts (getAcceptance) + components/ hooks/ validation/
    not-found/            NotFoundPage
    transaction-status/   TransactionStatusPage + hooks/useTransactionPolling + api.ts (getTransaction)
```

**Rules:**

- Outside `pages/`, a module with a test or other related files gets its own folder: `<name>/<name>.ts(x)`, `<name>.test.ts(x)` and an `index.ts` that re-exports it. Other modules import the folder, never the file inside (`vite.config.ts` is the exception: it needs the file path). A module that is a single file stays flat, and so do all page files. The tree above omits these folders.
- A page never imports from another page; shared code moves up to `design-system` or `state`.
- `design-system` does not know Redux.
- Endpoints are declared per page with `injectEndpoints`.

### State

- **RTK Query** owns server state: cache, polling and tag invalidation.
  - `listProducts` → `providesTags: Product/LIST`; `getProduct` → `providesTags: Product/<id>`.
  - Both pages query with `refetchOnMountOrArgChange: true`, so opening a page always shows fresh stock (step 5). Invalidations apply at once (`invalidationBehavior: 'immediately'`), even while a poll is in flight.
  - Requests that carry card data or the card token are plain `fetch` calls, never RTK Query: its arguments ride in dispatched actions and its results are stored. The status page that follows `POST /transactions` invalidates `Product` with `baseApi.util.invalidateTags`, and the summary does when the purchase is refused.
- **`checkoutSlice`**, persisted to localStorage, stores: contact and delivery details, installments, and once submitted the `productId`, card brand and last 4 digits. The URL is the step. `attempt` (`productId` and `idempotencyKey`) is saved before a payment is sent and cleared once the API answers it, so a retry, even after a refresh, can't charge twice. `transactionId` is the last recorded payment: seeing it approved clears everything saved, except an attempt still unanswered.
- **Card number, CVC and card token NEVER enter Redux or storage.** Number, CVC, expiry and holder live in the form's local state, cleared on tokenization and dropped on unmount. The token lives in `CheckoutFlow`'s state (a layout route), tied to its product: a refresh, leaving the checkout or going back to the form discards it, and the form asks for the card again.
- Rehydration validates shape and version; on mismatch the state is discarded.
- Redux devtools are disabled in production.

### Routes

| Route                                   | Screen                                                                 |
| --------------------------------------- | ---------------------------------------------------------------------- |
| `/`                                     | Store: the product list                                                |
| `/products/:productId`                  | Product (steps 1 and 5)                                                |
| `/products/:productId/checkout`         | Card and delivery modal over the product (step 2), via `<Outlet>`      |
| `/products/:productId/checkout/summary` | Summary backdrop (step 3); without a card token it returns to the form |
| `/transactions/:id`                     | Final status (step 4)                                                  |
| `*`                                     | Not found                                                              |

All routes render inside `AppLayout` (header with the logo linking to `/`). `src/app/routes.tsx` exports the route objects, so tests build a memory router from the same definitions.

A guard redirects when the previous step's data is missing.

### Status polling (step 4)

`useTransactionPolling` reads the transaction every 2 s while it is PENDING, and every 5 s after the first 30, when a non-blocking delay message appears.

- The id is in the URL, so polling resumes on its own after a refresh.
- A failed poll keeps the last answer. Only a failed first load shows an error, and a 404 or 400 stops.
- Each status change invalidates `Product`, so the product page never starts from old stock.
- An approved purchase clears the saved details, if it is this browser's last payment.

### Build-time constants and tests

- `vite.config.ts` reads the repository root `.env` (`envDir: '../..'`), fails the build when `VITE_API_URL` is empty, and defines `__API_URL__` and `__DEV__`. Code never reads `import.meta.env`, because ts-jest compiles to CommonJS, where it is a syntax error; Jest sets both constants as globals.
- Jest runs with `--experimental-vm-modules` (React Router 8 is ESM-only) in a jsdom environment that also exposes Node's `fetch` (`src/test/jsdom-with-fetch.cjs`).
- Page tests render the whole app at a URL (`renderApp`) against a stubbed `fetch` (`mockApi`), so routing, the store and RTK Query run for real.

### UI quality

- **Server states** as a discriminated union (`idle | loading | succeeded | failed`). `UiError` distinguishes `network | not-found | validation | conflict | server | gateway`.
- **Loading:** skeletons with the content's dimensions; spinner delayed ~300 ms; loading button with `aria-busy` and disabled (prevents double submit).
- **Interaction:** `hover` only on pointer devices; `focus-visible` always visible with a 2 px ring; `active` with `scale(.98)`; `disabled` always with a visible reason; field validation on `blur`, then on `change` after the first error.
- **Accessibility (WCAG 2.1 AA):** semantic HTML, `<label>` on every field and `autocomplete` (`cc-number`, `cc-exp`, `cc-csc`, `cc-name`, `email`, `tel`, `street-address`, …); `inputmode="numeric"`; `aria-invalid` + `aria-describedby` on errors; dialog with focus trap, Esc to close, `inert` background and focus return; `aria-live` for payment status; respect `prefers-reduced-motion`; `jest-axe` in tests.
- **Responsive:** mobile-first, also tested at 320 px; the modal is a bottom sheet on mobile and a ~480 px dialog from 768 px; the product goes 2 columns from 1024 px; `100dvh`, `safe-area-inset` and fields ≥ 16 px (avoids iOS zoom).
- **Security:** only the public key and API URL go in `VITE_*`; no `dangerouslySetInnerHTML`; CSP and other headers set in CloudFront.
- **Images:** WebP with `srcset`, explicit `width`/`height`, `fetchpriority="high"` on the main one and `loading="lazy"` on the rest.

---

## 5. Backend

### Hexagonal + ROP

```
src/
  shared/result.ts          own Result<T,E> (~30 lines): ok, err, map, flatMap, mapErr
  shared/errors.ts          DomainError union
  domain/{product,customer,delivery,transaction}/   entities + repository ports
  domain/payment/payment-gateway.port.ts
  application/use-cases/    list-products, get-product, get-acceptance, get-tokenization-key, create-and-pay-transaction, sync-transaction-status, handle-payment-event, get-customer, get-delivery
  infrastructure/
    http/                   controllers + DTOs + error-to-HTTP mapper (no business logic)
    persistence/typeorm/    repository adapters + migrations + seed
    payment-gateway/        fake gateway, sandbox HTTP adapter (integrity signature, event checksum), factory
  main.ts / migrate.ts       local entry points (lambda.ts arrives with infra-cdk)
```

- **Unit tests:** Jest mocks on the ports; no in-memory adapters.
- **Errors to HTTP:**

| Error                                                                               | Status |
| ----------------------------------------------------------------------------------- | ------ |
| `ProductNotFound`, `TransactionNotFound`, `CustomerNotFound`, `DeliveryNotFound`    | 404    |
| `InsufficientStock`, `InvalidStatusTransition`                                      | 409    |
| `EventRejected` (only `POST /payment-events`)                                       | 401    |
| `GatewayError` (`GET /acceptance`, `GET /tokenization-key`, `POST /payment-events`) | 502    |
| Validation (pipe with `whitelist` + `forbidNonWhitelisted`)                         | 400    |

`PAYMENT_GATEWAY` (`fake` by default, or `sandbox`) picks the adapter at startup; tests and local development use `FakePaymentGateway`. It mirrors the sandbox test cards from a card token shaped `tok_fake_<last4>_<suffix>`: `4242` is APPROVED, `1111` is DECLINED, and other digits are ERROR. A charge answers PENDING with a gateway id `fake_<STATUS>_<uuid>`, and the first status read returns that status. Keeping the status in the id makes the fake stateless, so it works across Lambda instances. An unrecognized token is a rejected charge, and an unrecognized id is a `GatewayError`. The fake rejects every payment event.

A charge fails in two ways. `ChargeRejected` (a 4xx other than 408) means the gateway did not charge, and the transaction becomes ERROR. `GatewayError` (timeout, network failure, 408, 5xx or unreadable answer) means the result is unclear, so the transaction stays PENDING and nothing is written: the gateway may have charged. `GatewayError` reaches HTTP, as a 502, only from `GET /acceptance`, `GET /tokenization-key` and `POST /payment-events`; during sync it leaves the transaction PENDING.

### API (`/api/v1`), documented with public Swagger

| Method | Path                | Notes                                                                                                                                                                 |
| ------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/products`         | list with stock                                                                                                                                                       |
| GET    | `/products/:id`     | includes both fees and `totalInCents` for one unit, so the summary computes nothing                                                                                   |
| GET    | `/acceptance`       | the terms and personal-data documents: token and link of each, from the gateway; 502 when it fails                                                                    |
| GET    | `/tokenization-key` | the gateway's public encryption key, as PEM; 502 when it fails or in `fake` mode                                                                                      |
| POST   | `/transactions`     | `Idempotency-Key` header; body: `{ productId, quantity: 1, customer, delivery, card: { token, brand, last4 }, acceptanceToken, personalDataAuthToken, installments }` |
| GET    | `/transactions/:id` | if still PENDING, syncs with the gateway (`SyncTransactionStatus`, the only place that queries its status apart from confirming an event)                             |
| POST   | `/payment-events`   | called by the gateway; 401 unless the event is genuine, 502 if it can't be read back, otherwise 200 with an empty body                                                |
| GET    | `/customers/:id`    |                                                                                                                                                                       |
| GET    | `/deliveries/:id`   |                                                                                                                                                                       |

**`POST /transactions`, one step that creates and charges (KISS):**

1. Upsert the customer by email and create the delivery as PENDING.
2. PENDING transaction + **stock reservation** (`UPDATE … SET stock = stock - :q WHERE id = :id AND stock >= :q`), all inside one SQL transaction.
3. Charge the gateway with the private key and the integrity signature.
4. If the gateway declines, the transaction becomes DECLINED; if it rejects the request, it becomes ERROR. Both release stock, and the transaction is returned with that status (not as a 502) so the client lands on a final state. If the gateway answers PENDING, the gateway id is stored and `GET /transactions/:id` or an event finishes it later. If the result is unclear, the transaction stays PENDING without a gateway id, holding its stock, until an event finishes it; a failed status query keeps it PENDING so polling continues.
5. Response: `{ id, reference, status, totalInCents, … }`.
6. A repeated request with the same `Idempotency-Key` returns the existing transaction. The key is looked up before recording, and again if recording finds no stock: an overlapping first attempt may have taken the last unit.

**On APPROVED** (at charge, sync or event): reserved stock is confirmed and the delivery becomes ASSIGNED. On DECLINED or ERROR, stock is released and the delivery is cancelled.

**Fees and total are computed only in the backend.** The frontend only displays them.

### Data model (PostgreSQL)

| Table          | Columns                                                                                                                                                                                                                      | Constraints                                                                                                                       |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `products`     | id, name, description, price_in_cents, stock, image_url                                                                                                                                                                      | `CHECK (stock >= 0)`                                                                                                              |
| `customers`    | id, email, full_name, phone                                                                                                                                                                                                  | `UNIQUE (email)`                                                                                                                  |
| `transactions` | id, reference, idempotency_key, product_id, customer_id, quantity, amount_in_cents, base_fee_in_cents, delivery_fee_in_cents, total_in_cents, status, gateway_transaction_id, card_brand, card_last4, created_at, updated_at | `UNIQUE (reference)`, `UNIQUE (idempotency_key)`, FKs to products and customers, `status IN (PENDING, APPROVED, DECLINED, ERROR)` |
| `deliveries`   | id, transaction_id, customer_id, recipient_name, phone, address, city, region, postal_code, status                                                                                                                           | FKs; `status IN (PENDING, ASSIGNED, CANCELLED)`                                                                                   |

- Money is always **integer cents, COP** (`integer` columns, up to about 21M COP per value).
- Hand-written TypeORM migrations; a seed migration inserts the test products.
- Persistence models use `EntitySchema` (no decorators); the domain types stay ORM-free.
- `applyResolution` updates the transaction only `WHERE status = 'PENDING'` and applies the stock and delivery effects only if that row changed, so concurrent polls finalize a transaction once. It returns the stored transaction, so a request that loses the race returns the winner's state.
- Backend tests run against a real PostgreSQL (`TEST_DATABASE_URL`), locally and as a CI service container.

### Gateway integration (sandbox)

Exact URLs, keys and flows come from the gateway's public docs. **Verify each endpoint in its docs before implementing it.**

1. **Backend:** `GET /acceptance` gets two acceptance tokens with the public key: the terms acceptance token and the personal-data authorization token. The browser can't make this call, because the gateway's endpoint answers the CORS preflight for its required header without CORS headers. The frontend asks for them when the summary opens, because they expire, and shows both links.
2. **Frontend:** tokenizes the card directly with the gateway using the public key: it gets the gateway's encryption key from `GET /tokenization-key`, because the gateway's key endpoint answers browsers without CORS headers, encrypts the card as a JWE (RSA-OAEP-256, A256GCM) and posts it. With `VITE_PAYMENT_GATEWAY=fake` it builds `tok_fake_<last4>_<uuid>` locally instead. **Card number and CVC never touch our API;** the card token only passes through it to the gateway and is never stored, logged or returned.
3. **Backend:** signs `sha256(reference + amountInCents + currency + integritySecret)` and creates the transaction with the private key, sending card token, both acceptance tokens, installments, email and reference.
4. **Backend:** queries the gateway transaction status with the private key when `GET /transactions/:id` finds it PENDING. A VOIDED status is recorded as DECLINED.
5. **Backend:** receives the gateway's events at `POST /payment-events`. An event is only a signal:
   - It is genuine if its environment is `test` and its checksum is `sha256(values of the properties it lists + timestamp + eventsSecret)`.
   - The documented events don't sign the purchase's reference, so the API reads the transaction back by its signed id with the private key. Reference, amount, currency and status come from that answer.
   - `HandlePaymentEvent` records the result if the amount and currency match and the purchase has no other gateway id. A mismatch changes nothing and logs the purchase's id.
   - The gateway sends an event again unless it gets a 200.

**Sandbox adapter (`SandboxPaymentGateway`):**

- **Calls:** `POST /transactions` and `GET /transactions/{id}` with `Authorization: Bearer <private key>`, and `GET /merchants/info` with `x-merchant-public-key: <public key>`, using Node's `fetch` with a 10 s timeout. No retries: an unclear charge and a failed status read keep PENDING.
- **Status mapping:** `PENDING`, `APPROVED`, `DECLINED` and `ERROR` map one to one, `VOIDED` maps to DECLINED, and anything else is a `GatewayError`, except at charge, where it is PENDING with the id kept.
- **Errors:** network failures, timeouts, non-2xx answers and unexpected bodies become a `GatewayError` (a 4xx charge other than 408, a `ChargeRejected`) with a fixed reason plus the HTTP status. Reasons never include request or response bodies, so the card token and keys can't leak.
- **Sandbox-only guard:** with `PAYMENT_GATEWAY=sandbox`, the API refuses to start unless `PAYMENT_API_URL` is `https` on a `sandbox.*` host and the keys carry the test prefixes (`pub_test_`, `prv_test_`, `test_integrity_`, `test_events_`). Production keys or URLs can't be configured by mistake.
- **Live check:** `pnpm --filter @card-checkout/backend test:sandbox` charges the approved and declined sandbox test cards end to end. CI never runs it.

**Environment variables** (generic names; values in `.env`, which is git-ignored, and in SSM on AWS; never committed):

```
# backend
PAYMENT_GATEWAY=fake           # fake (default) or sandbox
PAYMENT_API_URL=
PAYMENT_PUBLIC_KEY=
PAYMENT_PRIVATE_KEY=
PAYMENT_INTEGRITY_SECRET=
PAYMENT_EVENTS_SECRET=         # checks payment events
DATABASE_URL=
TEST_DATABASE_URL=            # tests only; name must end in _test
BASE_FEE_IN_CENTS=250000
DELIVERY_FEE_IN_CENTS=800000
CORS_ORIGIN=                  # optional: frontend origin allowed by CORS (unset: no CORS)
DATABASE_POOL_SIZE=           # optional, default 5 (1 on Lambda)
PORT=3000
# frontend
VITE_API_URL=
VITE_PAYMENT_GATEWAY=fake      # fake (default) or sandbox; same value as PAYMENT_GATEWAY
VITE_PAYMENT_API_URL=
VITE_PAYMENT_PUBLIC_KEY=
```

The sample fees (2,500 and 8,000 COP) are this project's own values.

---

## 6. Infrastructure (AWS, us-east-1)

```
Browser ──► CloudFront ─┬─► S3 (frontend, private, OAC)
    │                   └─► /api/* ──► API Gateway (HTTP API) ──► Lambda NestJS (in VPC) ─┬─► RDS PostgreSQL (private subnet)
    │                                                                                      └─► NAT instance ──► gateway sandbox
    └──► gateway sandbox (tokenization only)
```

- **Same origin:** CloudFront serves the frontend and forwards `/api/*` (no caching, every method, all viewer headers but `Host`) to the HTTP API. The frontend is built with `VITE_API_URL=/api/v1`, so the browser never makes a cross-origin API call and the API runs without CORS (`CORS_ORIGIN` is optional and unset in AWS).
- **SPA fallback:** a CloudFront Function on the frontend behavior rewrites paths without a file extension to `/index.html`. Distribution error responses are not used, because they would also replace the API's 404s.
- **Old builds:** a deploy keeps the bucket files that the new build doesn't have (`prune: false`), so a page opened before it can still download its scripts. They are only removed by hand.
- **CDK, `infra/` (`@card-checkout/infra`), two stacks:**
  - `CardCheckoutStack`:
    - VPC with public and private subnets;
    - private, encrypted RDS PostgreSQL 18 `db.t4g.micro` with a generated secret, reachable only from the functions' security group;
    - API and migrate functions on `nodejs24.x` ARM64: `nodejs26.x` is still a public preview on Lambda;
    - HTTP API throttled at 20 requests per second (burst 40);
    - S3 + CloudFront with Origin Access Control and a response headers policy (CSP with `connect-src 'self'` plus the sandbox origin, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`);
    - an AWS Budgets alert at 80% of USD 30 to the email given as context;
    - outputs `SiteUrl` and `ApiDocsUrl`.
  - `CardCheckoutGithubOidc` (deployed once, by hand): GitHub's OIDC provider and a role that only `main` of this repository can assume (by GitHub's immutable subject, which includes the owner and repository ids), and that may only assume the CDK bootstrap roles.
- **Configuration:** the functions' environment holds names, never secret values: `DATABASE_SECRET_ARN` and `PAYMENT_PARAMETERS_PATH` (`/card-checkout/payment`). At cold start `loadAwsEnv` reads the RDS secret into `DATABASE_URL` and the SSM parameters `public-key`, `private-key`, `integrity-secret` and `events-secret` into `PAYMENT_*`. `PAYMENT_GATEWAY` stays `fake` until those parameters exist.
- **Migrations on every deploy:** the migrate function is a CDK `TriggerFunction` that runs after the database exists and again whenever its bundle (and so the migrations) changes. A failed migration fails the deploy.
- **Packaging:** esbuild can't emit decorator metadata, so `infra/scripts/bundle.mjs` bundles the backend's `tsc` output (`dist/lambda.js`, `dist/migrate-lambda.js`) into `infra/build/`. `swagger-ui-dist` is copied next to the API bundle.
- **NAT:** a Lambda inside the VPC (to reach RDS) loses internet access and must reach the gateway. `NatProvider.instanceV2` with `t4g.micro` (≈ USD 10/month; `t4g.nano` runs out of memory during its setup) replaces a managed NAT Gateway (≈ USD 37/month). It accepts traffic only from inside the VPC.
- **Connections:** a 1-connection pool (`DATABASE_POOL_SIZE=1`) reused across invocations; no RDS Proxy.
- **Deploy:** `.github/workflows/deploy.yml` runs after CI succeeds on a push to `main` (or by hand), one at a time. It assumes the OIDC role (no stored keys) and runs `cdk deploy` with context from repository variables and secrets (the sandbox URL and the budget email are secrets, so they stay out of the public logs). It skips until `AWS_DEPLOY_ROLE_ARN` is set.
- **Estimated cost:** ≈ USD 23–28/month. `cdk destroy` after evaluation.
- **Local:** `docker compose up` (PostgreSQL only) + `pnpm dev`.

---

## 7. Principles

**YAGNI, DRY, KISS:**

- Nothing "just in case": if the requirements or a real case don't demand it, it stays out.
- Abstract on the third repetition.
- Every dependency justifies its weight.
- Between two correct solutions, pick the one you can explain in one sentence.

**Single source of truth:**

- fees and total → backend;
- state transitions → `Transaction` entity;
- gateway sync → `SyncTransactionStatus`, and `HandlePaymentEvent` for events;
- card validation → frontend;
- styles → tokens.

**Validating in frontend and backend is not duplication:** they are different trust boundaries.

**Future improvements** (for the README, not to build now): scheduled job that expires abandoned PENDING transactions (an unclear charge with no event holds its stock until someone fixes it by hand); looking an unclear charge up by reference; recording a void after approval; quantity selector.

---

## 8. Design

**Wireframe decisions:** step 2 is one form with three sections (card, contact, delivery); the terms checkbox lives in the summary; installments selector defaults to 1; one unit per purchase.

**Visual direction: "Tiendita"**, minimalist and friendly: white cards on a warm gray canvas, round shapes, one soft shadow and a single strawberry accent. It replaced the first direction ("Mercado Fino") after both were reviewed on a design canvas.

| Token          | Value                                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| Canvas         | `#F7F5F2` (page)                                                                                                |
| Surface        | `#FFFFFF` (cards, sheets, inputs)                                                                               |
| Ink            | `#1F1D1C`                                                                                                       |
| Muted          | `#6A6461` (secondary text)                                                                                      |
| Primary        | `#C93D62` strawberry, white text; main action only                                                              |
| Line           | `#ECE8E4` dividers; `#8C8682` (`line-strong`) for input and chip borders                                        |
| Butter         | `#FFF0C2`, only for the stock sticker                                                                           |
| Success, error | `#2F7A55`, `#B42D45`                                                                                            |
| Typography     | Figtree, self-hosted; titles 700 with −3% tracking; body 400 at 16 px; prices 700                               |
| Radius         | inputs 12 px, photos 24 px, cards 28 px; buttons, chips and badges fully round                                  |
| Depth          | one soft shadow `0 6px 24px` at 8% ink, for anything that floats                                                |
| Selection      | solid ink pill with white text (chips)                                                                          |
| Signature      | butter "Only N left" sticker tilted −4° with a small heart; bouncing three-dot loader; friendly, short messages |

**Contrast:** every text pair passes AA (the lowest is white on primary at 4.85:1), and control borders reach 3:1 (`line-strong`, 3.59:1). The frontend checks these ratios in a test that reads the tokens file, and a second test fails on any hex color outside it. Prices go through `formatCop` (`domain/money/money.ts`), which formats integer cents as `es-CO` pesos without decimals.

---

## 9. Roadmap (one OpenSpec change, branch and PR each)

1. `chore/monorepo-setup`: pnpm, tsconfig, ESLint, Prettier, CI and docker-compose.
2. `feat/backend-domain`: entities, Result and ports, with tests.
3. `feat/backend-persistence`: TypeORM, migrations and seed.
4. `feat/backend-api`: controllers, DTOs and Swagger.
5. `feat/fake-payment-gateway`: a fake gateway mirroring the sandbox test cards, plus the second acceptance token. Then `feat/backend-payment-gateway`: the sandbox HTTP adapter, signature and sandbox-only guard.
6. `feat/frontend-design-system`: tokens and base components.
7. `feat/frontend-product-page`.
8. `feat/frontend-checkout`: form, validation and tokenization.
9. `feat/frontend-summary-and-status`: summary, payment and polling.
10. `feat/infra-cdk`: stack and deploy.
11. `docs/readme`: data model, Swagger, coverage and decisions.

Coverage stays above 80% on every PR; the threshold is configured in Jest so CI fails below it.
