# Design

## Context

`apps/backend` does not exist yet. The root gates from `monorepo-setup` (lint, typecheck, per-package Jest with an 80% threshold) apply to it as soon as it is a workspace package. `docs/architecture.md` section 5 fixes the folder layout (`shared`, `domain`, `application`), the error union, the `POST /transactions` flow and the data model; this design settles the parts it leaves open: how atomicity is expressed through ports, where the gateway-failure rule lives, and how ids and references are produced.

NestJS arrives with `backend-api`. Its default is CommonJS, so this package compiles as CommonJS from the start to avoid a module-system switch later.

## Goals / Non-Goals

**Goals:**

- Every rule in the specs lives in `domain` or `application` and is covered by unit tests with mocked ports.
- Ports are the smallest set the use cases need; each adapter method is a mechanical persistence or HTTP step with no decisions in it.

**Non-Goals:**

- Input validation (emails, lengths, quantity bounds): the HTTP DTO layer owns it in `backend-api`.
- NestJS decorators or DI tokens on domain classes; wiring happens in `backend-api`.

## Decisions

**Package.** `apps/backend` (`@card-checkout/backend`, private, CommonJS), `tsconfig.json` extending the base with `module: commonjs`, `target: ES2024`. Dev dependencies from the catalog: `typescript`, `jest`, `ts-jest`, `@types/jest` 30.0.0 and `@types/node` 26.6.11 (new catalog entries). `jest.config.mjs` spreads the root base, uses `ts-jest`, and limits coverage to `src/**/*.ts` excluding `*.port.ts` and `index.ts` (interfaces have no runtime code).

**Result.** `src/shared/result.ts`: a discriminated union `{ ok: true; value: T } | { ok: false; error: E }` with `ok`, `err`, `map`, `flatMap` and `mapErr` as standalone functions, plus `isOk` / `isErr` guards. Async use cases return `Promise<Result<T, E>>` and chain with early returns on `!r.ok`, which reads clearly without an async-pipe helper. _Alternative:_ a library such as neverthrow, rejected as a dependency for ~30 lines; a class-based Result, rejected because plain objects serialize and compare in tests trivially.

**Errors.** `src/shared/errors.ts`: `DomainError` is a union of tagged objects `{ type: 'ProductNotFound' | 'TransactionNotFound' | 'CustomerNotFound' | 'DeliveryNotFound' | 'InsufficientStock' | 'InvalidStatusTransition' | 'IdempotencyKeyTaken' | 'GatewayError', ... }` with small constructor functions. Each use case declares the subset it can return, so the HTTP mapper in `backend-api` can switch exhaustively. `CustomerNotFound` and `DeliveryNotFound` are added to the architecture's error table (404). `IdempotencyKeyTaken` never leaves the application layer.

**Entities as data plus pure functions.** Entities are readonly types with pure functions next to them (`calculateTotals`, `resolveTransaction`), not classes with mutable state. Rules stay testable without mocks, and adapters map rows to plain objects.

**Transitions and effects decided in one function.** `resolveTransaction(transaction, outcome)` in `domain/transaction` is the single source of truth for transitions. For a final status it returns `Result<Resolution, InvalidStatusTransition>`, where `Resolution = { transaction, deliveryStatus: 'ASSIGNED' | 'CANCELLED', stockToRelease: number }`. For pending it returns the transaction with the gateway id and no effects. The repository applies a resolution as one SQL transaction without deciding anything. _Alternative:_ `transactionRepository.save()` inferring effects from the status change, rejected because it moves a business rule into the adapter.

**Ports (minimal set).**

- `ProductRepository`: `findAll()`, `findById(id)`.
- `CustomerRepository`: `findById(id)`.
- `DeliveryRepository`: `findById(id)`.
- `TransactionRepository`: `findById(id)`, `findByIdempotencyKey(key)`, `createPending(draft)` and `applyResolution(resolution)`. `createPending` atomically upserts the customer by email, reserves stock with the conditional update, and inserts the transaction and its pending delivery. It returns `Result<Transaction, ProductNotFound | InsufficientStock | IdempotencyKeyTaken>`.
- `PaymentGateway`: `charge(request)` returns `Result<{ gatewayTransactionId, status }, GatewayError>`; `getStatus(gatewayTransactionId)` returns `Result<status, GatewayError>`.

Purchase creation is one repository method because the architecture requires steps 1 and 2 in one SQL transaction. A generic unit-of-work port would add an abstraction for a single caller. Ports return `null` for not-found lookups; use cases turn that into the typed error.

**Ids and references.** `createPending` lets the database generate ids. Use cases receive a `generateReference: () => string` function in their dependencies (`crypto.randomUUID` in production, fixed values in tests) instead of a port, because it is one pure function.

**Fees from configuration.** Use cases receive `fees: { baseFeeInCents, deliveryFeeInCents }` as a constructor argument; `backend-api` reads them from env. Domain code never reads `process.env`.

**Gateway failure at charge becomes ERROR, not a 502.** When `charge` returns `GatewayError`, the use case resolves the transaction as `ERROR` (stock released, delivery cancelled) and returns it on the ok track, so the client lands on the status page with a final state. During sync, a `GatewayError` keeps the transaction pending and returns it, so polling continues. `GatewayError` therefore never reaches HTTP from these use cases. `docs/architecture.md` is updated: its "Result error track" wording for `POST /transactions` and the `GatewayError → 502` row now describe this behavior.

**Idempotency race.** The use case first calls `findByIdempotencyKey`. If `createPending` still returns `IdempotencyKeyTaken` (two concurrent requests), it re-reads by key and returns that transaction. The `UNIQUE (idempotency_key)` constraint in `backend-persistence` makes the adapter raise this case.

**Use cases** in `src/application/use-cases/`, one class each with an `execute` method and a constructor taking only the ports, functions and config it uses: `ListProducts`, `GetProduct`, `CreateAndPayTransaction`, `SyncTransactionStatus` (used by "get transaction"), `GetCustomer`, `GetDelivery`. The architecture lists four; the two lookups are added because the API exposes `/customers/:id` and `/deliveries/:id`.

**Tests.** One spec file per entity function and per use case, mirroring the scenarios in `specs/`. Ports are `jest.Mocked<Port>` objects built by small factory helpers in a shared test helper module (allowed by DRY once three test files repeat them). No in-memory adapters.

## Risks / Trade-offs

- [A timeout after the gateway actually charged would be marked ERROR and release stock] → acceptable in sandbox. Recorded as a future improvement in the architecture doc: keep the transaction pending on timeouts and reconcile by reference once the gateway adapter shows how lookups by reference work.
- [`createPending` is a large adapter method] → it has no decisions, only ordered writes in one SQL transaction; `backend-persistence` covers it with integration tests against PostgreSQL.
- [Use cases are framework-free classes, so NestJS DI needs explicit providers] → one `useFactory` per use case in `backend-api`; this keeps the domain free of decorators.
