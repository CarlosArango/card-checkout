# data-store Specification

## Purpose

Defines how the backend's data is stored: the schema and the constraints the database itself enforces, how the schema is created and evolved, and the catalog of products it starts with.

## Requirements

### Requirement: Schema is created by migrations

The database schema SHALL be created and changed only by versioned migrations, applied in order, and applying them to an empty database SHALL produce the products, customers, transactions and deliveries tables.

#### Scenario: Empty database

- **WHEN** migrations are applied to an empty database
- **THEN** the four tables exist and every migration is recorded as executed

#### Scenario: Already migrated

- **WHEN** migrations are applied to a database where all of them already ran
- **THEN** nothing changes and no migration runs twice

#### Scenario: Revert

- **WHEN** the latest migration is reverted
- **THEN** its changes are undone and it is no longer recorded as executed

### Requirement: Database enforces data integrity

The database SHALL reject a negative product stock, a duplicate customer email, a duplicate transaction reference or idempotency key, a transaction or delivery status outside its allowed values, negative money amounts, and references to rows that do not exist.

#### Scenario: Negative stock

- **WHEN** a write would leave a product's stock below zero
- **THEN** the database rejects it

#### Scenario: Duplicate idempotency key

- **WHEN** a second transaction is inserted with an idempotency key that already exists
- **THEN** the database rejects it

#### Scenario: Unknown status

- **WHEN** a transaction is written with a status other than PENDING, APPROVED, DECLINED or ERROR
- **THEN** the database rejects it

### Requirement: Catalog is seeded

Applying the migrations SHALL leave the catalog with a fixed set of test products, each with a name, description, positive price in cents, positive stock and an image path. There is no way to create products through the API.

#### Scenario: Fresh database

- **WHEN** migrations are applied to an empty database
- **THEN** listing products returns the seeded products with their stock

### Requirement: Card data is not stored beyond display fields

The schema SHALL have no column for card numbers, CVC or card tokens; only the card brand and last four digits are stored on the transaction.

#### Scenario: Transaction columns

- **WHEN** the transactions table is inspected
- **THEN** it has card brand and last-four columns and no column that can hold a card number, CVC or token
