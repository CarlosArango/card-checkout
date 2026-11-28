# Proposal

## Why

The domain, use cases and persistence exist, but nothing can call them. The challenge requires a NestJS API with resources for stock, transactions, customers and deliveries, and a public Swagger page. The frontend changes that come next need this API to build against.

## What Changes

- NestJS 12.6.3 on Express, in `apps/backend`. Controllers only map HTTP to the existing use cases; the use cases stay free of Nest. Six routes go under `/api/v1`:
  - `GET /products` and `GET /products/:id`;
  - `POST /transactions` (with an `Idempotency-Key` header) and `GET /transactions/:id`;
  - `GET /customers/:id` and `GET /deliveries/:id`.
- Request and response types are defined in `packages/contracts`. The backend DTOs implement them.
- Validation:
  - Bodies are validated with class-validator, and unknown fields are rejected (`whitelist` + `forbidNonWhitelisted`).
  - Ids in the path must be UUIDs.
  - `Idempotency-Key` must be a UUID.
- Domain errors map to 404 or 409, with a body that names the error. Unexpected errors become a generic 500 with no details.
- The card token only passes through: it goes to the gateway and is never stored, logged, returned or echoed in validation errors. Card number and CVC are rejected as unknown fields.
- Swagger UI and the OpenAPI JSON are served publicly at `/api/docs`.
- Helmet sets the security headers. CORS allows only the configured frontend origin and the `Idempotency-Key` header.
- Configuration is read from env vars and checked at startup:
  - required: `DATABASE_URL`, `BASE_FEE_IN_CENTS`, `DELIVERY_FEE_IN_CENTS`, `CORS_ORIGIN`;
  - optional: `PORT`.
    An invalid value stops the app from starting.
- The `PaymentGateway` port gets a placeholder adapter, `NotConfiguredPaymentGateway`, that always fails. Until the `payment-gateway` change replaces it, `POST /transactions` records the purchase, the charge fails, and the transaction ends as ERROR with its stock released. It never pretends to approve.
- New backend scripts: `build` (tsc), `start`, `dev`, and `migrate`, which applies migrations to `DATABASE_URL`.
- Changes to `docs/architecture.md`:
  - `@nestjs/throttler` is dropped: API Gateway throttles globally, while an in-memory limiter only covers one Lambda instance.
  - `@nestjs/config` is dropped: a small typed loader is enough.
  - The Lambda handler moves to `infra-cdk`.
  - The rule on the card token is clarified.

**Out of scope:**

- the real gateway adapter, signature and status queries (`payment-gateway`);
- the Lambda handler and deploy (`infra-cdk`);
- rate limiting in the app;
- authentication (the challenge has none);
- any endpoint to create products.

## Capabilities

### New Capabilities

- `http-api`: the public HTTP interface. Covers routes and status codes, request validation, the error body, the card-token rule at the boundary, API docs, security headers and CORS, and startup configuration.

### Modified Capabilities

- `local-dev-environment`: adds running the API locally and applying migrations to the development database.

## Impact

- **`apps/backend`:**
  - new `src/infrastructure/http/` (module, controllers, DTOs, error mapping, config) and `src/infrastructure/payment-gateway/not-configured.gateway.ts`;
  - `src/main.ts` and `src/migrate.ts`;
  - `tsconfig.json` enables `experimentalDecorators` and `emitDecoratorMetadata`, and `tsconfig.build.json` emits to `dist/`.
- **`packages/contracts`:** API request and response types. The backend depends on it through `workspace:*`.
- **New catalog entries:** `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, `@nestjs/testing`, `@nestjs/swagger`, `class-validator`, `class-transformer`, `helmet`, `reflect-metadata`, `rxjs`, `supertest`, `@types/supertest`, `@types/express`.
- **Updated files:** `.env.example`, the README, `docs/architecture.md` and `CLAUDE.md`. `CLAUDE.md` is only reworded on the card token.
