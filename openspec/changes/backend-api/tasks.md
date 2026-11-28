# Tasks

## 1. Dependencies, build and wiring proof

- [x] 1.1 Add the NestJS, Swagger, class-validator, class-transformer, Helmet, reflect-metadata, rxjs, supertest and type packages to the catalog and `apps/backend`, plus `@card-checkout/contracts` as `workspace:*`; verify `pnpm install` and `pnpm typecheck` pass
- [x] 1.2 Enable `experimentalDecorators` and `emitDecoratorMetadata`, add `tsconfig.build.json` and the `build`, `start`, `dev` and `migrate` scripts; verify `pnpm --filter @card-checkout/backend build` emits `dist/main.js`
- [x] 1.3 Verify with a smoke test that a Nest testing module injects a `useFactory` provider through `@Inject(TOKEN)` with an `import type` interface, and that `ValidationPipe` rejects an invalid DTO under ts-jest

## 2. Contracts and config

- [x] 2.1 Define the request and response types in `packages/contracts`; verify `pnpm typecheck` passes in both packages
- [x] 2.2 Implement `loadConfig(env)` with unit tests for valid config, each missing variable and an invalid fee

## 3. App shell

- [ ] 3.1 Add the tokens, `NotConfiguredPaymentGateway` (with a unit test), `AppModule.forRoot(config)` with factory providers for the data source, repositories and use cases, and `createApp(config)`; verify with a test that the app boots against the test database and closes cleanly
- [ ] 3.2 Add `toHttpException`, `unwrap` and the presenters, with unit tests covering every `DomainError` type

## 4. Routes

- [ ] 4.1 Add the products controller; verify with HTTP tests for list, get with fees, unknown id (404) and malformed id (400)
- [ ] 4.2 Add the customers and deliveries controllers; verify with HTTP tests for found, unknown (404) and malformed (400)
- [ ] 4.3 Add the create-transaction DTOs and the `IdempotencyKey` decorator; verify with HTTP tests for missing or invalid key, unknown fields, card number or CVC sent, quantity other than 1, bad last four, and that a 400 body never contains the token
- [ ] 4.4 Add the transactions controller; verify with HTTP tests for:
  - an approved purchase (201, no token in the response or the database);
  - an idempotent retry;
  - out of stock (409);
  - the placeholder gateway giving ERROR with stock released;
  - email casing reusing the customer;
  - `GET /transactions/:id` found and unknown
- [ ] 4.5 Verify with an HTTP test that an unexpected error answers 500 with a generic body

## 5. Docs, headers and CORS

- [ ] 5.1 Add Swagger decorators and setup; verify with a test that `/api/docs-json` lists all six routes and the `Idempotency-Key` header, and that `/api/docs` answers 200
- [ ] 5.2 Add Helmet (with the relaxed CSP only on `/api/docs`) and CORS; verify with tests for `nosniff`, no `X-Powered-By`, an allowed preflight from the configured origin and no CORS headers for another origin

## 6. Local run and docs

- [ ] 6.1 Add `main.ts` and `migrate.ts`, `CORS_ORIGIN` and `PORT` in `.env.example`, and README steps; verify by running `migrate` then `start` against the development database, and checking that `GET /api/v1/products` returns the seeded products and `/api/docs` loads
- [ ] 6.2 Update `docs/architecture.md` (throttler and `@nestjs/config` dropped, Lambda handler moved to `infra-cdk`, card token passes through only, placeholder gateway) and the card-token wording in `CLAUDE.md` and `openspec/config.yaml`; verify by reading that the three agree

## 7. Gates

- [ ] 7.1 Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck` and `pnpm test`, and verify all pass with coverage above 80%; verify CI passes on the PR

## Workflow follow-up

- Push the branch and open the PR.
- Archive the change inside the PR before merging.
- Squash merge.
