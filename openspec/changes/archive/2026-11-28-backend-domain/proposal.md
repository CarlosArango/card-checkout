# Proposal

## Why

The checkout's business rules (fees and total, stock reservation, idempotent payment, transaction state transitions and their effects on stock and delivery) must exist and be fully tested before any adapter, HTTP endpoint or gateway client is built on top of them. Keeping them in a framework-free core is also what makes the hexagonal and ROP bonus points real rather than nominal.

## What Changes

- New `apps/backend` package (TypeScript + Jest only; no NestJS, database or HTTP client yet) wired into the existing lint, typecheck, test and coverage gates.
- `Result<T, E>` with `ok`, `err`, `map`, `flatMap` and `mapErr`, and a `DomainError` union for every expected failure.
- Domain entities and rules for products, customers, deliveries and transactions, including the only place where transaction status transitions are decided and what each final status does to stock and delivery.
- Fee and total calculation in integer cents (COP).
- Ports: repositories for products, customers, deliveries and transactions, and a payment-gateway port (charge, get status).
- Use cases: list products, get product (with fees), create-and-pay transaction (idempotent), sync transaction status, get transaction, get customer, get delivery. All are tested with Jest mocks of the ports.
- `docs/architecture.md` updated where this change settles details the doc left open (see design.md).

**Out of scope:** NestJS modules and controllers, DTO validation, persistence adapters, migrations and seed, the gateway HTTP adapter and integrity signature, configuration loading, and the quantity selector (quantity stays 1 at the API level).

## Capabilities

### New Capabilities

- `catalog`: listing products with their stock, and getting one product with the fees needed to show the summary before paying.
- `payments`: creating and charging a transaction in one step: totals, stock reservation, idempotency and how each gateway outcome is recorded.
- `transaction-lifecycle`: the allowed status transitions, syncing a pending transaction with the gateway, and the effects of each final status on stock and delivery.
- `customer-delivery-lookup`: reading a customer or a delivery by id.

### Modified Capabilities

None.

## Impact

- New package `apps/backend` with `src/shared`, `src/domain` and `src/application`.
- New dev dependencies for that package only through the catalog (TypeScript, Jest, ts-jest, `@types/jest`).
- `docs/architecture.md`: error table and `POST /transactions` gateway-failure wording.
- Later changes (`backend-persistence`, `backend-api`, `payment-gateway`) implement these ports and call these use cases without changing the rules.
