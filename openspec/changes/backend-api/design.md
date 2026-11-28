# Design

## Context

`apps/backend` has framework-free use cases (`ListProducts`, `GetProduct`, `CreateAndPayTransaction`, `SyncTransactionStatus`, `GetCustomer`, `GetDelivery`) and TypeORM adapters behind a `createDataSource` factory. Tests run under ts-jest against a real PostgreSQL. The backend tsconfig is `noEmit`, the base config sets `isolatedModules`, and nothing enables decorators yet. Node 26 can run TypeScript by stripping types, but not decorators, so Nest code must be compiled by `tsc`. `packages/contracts` exists but is empty.

## Goals / Non-Goals

**Goals:**

- Six routes that only translate HTTP to use cases and back.
- Every spec scenario tested end to end with supertest against the test database.
- Nothing about card data beyond brand and last four survives past the gateway call.

**Non-Goals:**

- The Lambda entry point, bundling and deploy.
- Authentication, rate limiting in the app, request logging.

## Decisions

**Wiring with factories and tokens.** Ports are bound to string tokens in `infrastructure/http/tokens.ts`:

- `PRODUCTS`, `CUSTOMERS`, `DELIVERIES`, `TRANSACTIONS` and `PAYMENT_GATEWAY`;
- `DATA_SOURCE` and `CONFIG`.

Use cases are registered with `useFactory` and `inject`, so they need no Nest decorators and their unit tests stay as they are. `DATA_SOURCE` is an async factory that initializes `createDataSource({ url, poolSize: 5 })`. The module destroys it on shutdown. _Alternative:_ `@nestjs/typeorm`, rejected because the factory already exists, and the integration would add a dependency and a second way to configure TypeORM.

**One `AppModule`, built from config.** `AppModule.forRoot(config)` returns a dynamic module, so tests pass a config that points at the test database without touching `process.env`. `createApp(config)` builds the Nest app and applies:

- the global prefix `api/v1`;
- the validation pipe;
- Helmet and CORS;
- Swagger.

Both `main.ts` and the tests call it. `main.ts` only loads the config, calls `createApp` and listens. It and `migrate.ts` are excluded from coverage because they are three-line entry points; the logic they call is tested.

**Config without `@nestjs/config`.** `loadConfig(env)` is a pure function. It returns a typed `AppConfig` (`databaseUrl`, `fees`, `corsOrigin`, `port`) or throws an `Error` naming the first missing or invalid variable. `main.ts` calls it before creating the app, so the app fails fast. Unit-tested directly. _Alternative:_ `@nestjs/config` with a validation schema, rejected as a dependency that adds nothing over ten lines.

**Decorators.** The backend tsconfig enables `experimentalDecorators` and `emitDecoratorMetadata`. Together with `isolatedModules`, TypeScript requires every type used in a decorated signature to exist at runtime. Constructor parameters are therefore injected with `@Inject(TOKEN)` and typed with interfaces imported via `import type`. Task 1.3 proves this works under ts-jest with a small smoke test, before any controller is written.

**NestJS 12 is ESM-only; the backend stays CommonJS.** Nest 12 packages are `"type": "module"`.

- **At runtime**, Node 26 `require`s ES modules natively, so the compiled CommonJS output loads Nest with no flag.
- **Under Jest**, loading an ES module from CommonJS needs `vm.SyntheticModule`, so the test script sets `NODE_OPTIONS="--experimental-vm-modules --disable-warning=ExperimentalWarning"`.

_Alternative:_ switch the backend to ESM (`"type": "module"`, `nodenext`), rejected because it means `.js` suffixes on every relative import and ESM Jest mocking, while today's CommonJS setup works with one flag.

**Controllers map, nothing else.** Each handler:

1. calls one use case;
2. unwraps the `Result` with `unwrap(result)`, which throws `toHttpException(error)` on `err`;
3. maps the value through a presenter function (`toTransactionResponse`, …) into the contract type.

`toHttpException` is an exhaustive `switch` on `DomainError['type']`:

- `NotFoundException` for the four not-found errors;
- `ConflictException` for `InsufficientStock` and `InvalidStatusTransition`;
- a 500 for `IdempotencyKeyTaken` and `GatewayError`, which the use cases never return to callers.

The body is `{ statusCode, error, message, code }`. Anything thrown that is not an `HttpException` falls to Nest's default handler, which answers `{ statusCode: 500, message: 'Internal server error' }` with no details.

**Validation.** `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` runs globally. Path ids use `ParseUUIDPipe`, and the `Idempotency-Key` header is read with a small `IdempotencyKey` param decorator that checks it is a UUID. DTO rules:

| Field                           | Rule                                                                                |
| ------------------------------- | ----------------------------------------------------------------------------------- |
| `quantity`                      | `@IsInt() @Min(1) @Max(1)` (one unit per purchase, per the wireframe)               |
| `installments`                  | integer from 1 to 36                                                                |
| `card.token`, `acceptanceToken` | non-empty strings, at most 512 characters                                           |
| `card.brand`                    | `@IsIn(['VISA', 'MASTERCARD', 'AMEX', 'DINERS', 'OTHER'])`                          |
| `card.last4`                    | `/^\d{4}$/`                                                                         |
| `customer.email`                | trimmed and lowercased with `@Transform`, then `@IsEmail()`, at most 254 characters |
| `customer.phone`                | `/^\+?\d{7,15}$/`                                                                   |
| delivery text fields            | non-empty, at most 200 characters                                                   |
| `postalCode`                    | `/^\d{6}$/` (Colombian format)                                                      |

The default class-validator messages name the property but never its value, so the token cannot leak through a 400.

**Response shapes.** Responses come from presenters, not entities:

- `TransactionResponse` leaves out `idempotencyKey` and `gatewayTransactionId`;
- `ProductDetailResponse` adds `baseFeeInCents` and `deliveryFeeInCents`.

`POST /transactions` always answers 201, including when an idempotent retry returns the existing transaction. Telling the two apart would need the use case to report it, and no client needs that.

**Contracts.** `packages/contracts/src/index.ts` exports:

- request types: `CreateTransactionRequest`, `CustomerDetails`, `DeliveryAddress`, `CardSummary` (brand and last four);
- response types: `ProductResponse`, `ProductDetailResponse`, `TransactionResponse`, `CustomerResponse`, `DeliveryResponse`, `ErrorResponse`;
- the `TransactionStatus` and `DeliveryStatus` unions.

Backend DTO classes `implements` them, and the backend imports them with `import type` only.

**Placeholder gateway.** `NotConfiguredPaymentGateway` returns `err(gatewayError('payment gateway not configured'))` from both methods. Through the existing use case, a charge failure records ERROR and releases stock, so the full flow works end to end without pretending to approve. The `payment-gateway` change replaces the binding.

**Swagger.** `@nestjs/swagger` serves the UI at `/api/docs` and the JSON at `/api/docs-json`. DTOs carry explicit `@ApiProperty` decorators (no CLI plugin, since the build is plain `tsc`). Token examples are clearly fake (`tok_test_example`). Helmet's default CSP blocks the Swagger UI's inline script, so the docs route gets a relaxed CSP. Every other route keeps Helmet's defaults. Task 5.2 verifies this in a test.

**CORS.** `enableCors({ origin: config.corsOrigin, allowedHeaders: ['Content-Type', 'Idempotency-Key'], methods: ['GET', 'POST'] })`. There is a single origin because there is a single frontend.

**Build and run.**

- `tsconfig.build.json` extends the backend tsconfig with `noEmit: false` and `outDir: dist`, and excludes tests and `src/test`.
- `build` runs `tsc -p tsconfig.build.json`.
- `start` runs `node --env-file-if-exists=../../.env dist/main.js`.
- `migrate` runs `node --env-file-if-exists=../../.env dist/migrate.js`, which initializes the data source from `DATABASE_URL` and runs `runMigrations()`.
- `dev` runs `pnpm run "/^dev:/"`, which starts `dev:build` (`tsc --watch`) and `dev:start` (`node --watch`) in parallel, with no extra dependency.
- The API does not migrate on boot. Migrations are an explicit step, locally and in deploy.

_Alternative:_ `@nestjs/cli`, rejected because it is a large toolchain for what `tsc` and `node --watch` already do.

**Tests.** HTTP tests live next to the controllers as `*.test.ts`. They build the app with `createApp` against the test database and use `resetData` between tests. They override `PAYMENT_GATEWAY` with `mockGateway()` where a specific gateway answer matters, and use the real placeholder in one test.

## Risks / Trade-offs

- [NestJS 12 APIs differ from what this design assumes (dynamic modules, `ParseUUIDPipe`, `SwaggerModule.setup` paths)] → the first tasks build a minimal app and fail early. If an API moved, update this design before going on.
- [Customer and delivery lookups by id expose PII to anyone holding the UUID] → acceptable for the challenge, which has no auth. Ids are random UUIDs, never listed, and only returned to the buyer. Noted as a future improvement.
- [Always answering 201 hides whether a retry created anything] → harmless for the client, which only needs the transaction.
- [Relaxing the CSP for Swagger] → scoped to `/api/docs` only.
