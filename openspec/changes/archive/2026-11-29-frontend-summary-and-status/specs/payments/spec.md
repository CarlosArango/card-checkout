# Spec Delta

## MODIFIED Requirements

### Requirement: Payment request is idempotent

The system SHALL accept an idempotency key with each purchase and SHALL return the existing transaction, without recording or charging anything again, when a purchase with the same key already exists, including when the request fails for lack of stock because that purchase took the last unit.

#### Scenario: Repeated request

- **WHEN** a purchase is created with an idempotency key that an existing transaction already has
- **THEN** that existing transaction is returned in its current state and the gateway is not called again

#### Scenario: Concurrent duplicate

- **WHEN** two purchases with the same idempotency key race and the second one fails to record because the key is already taken
- **THEN** the second request returns the transaction recorded by the first one

#### Scenario: Retry overlapping the purchase of the last unit

- **WHEN** a purchase finds no transaction for its key, and recording it fails with insufficient stock because a purchase with the same key took the last unit meanwhile
- **THEN** that transaction is returned and the gateway is not called again

#### Scenario: Out of stock with a new key

- **WHEN** recording a purchase fails with insufficient stock and no transaction has its key
- **THEN** an insufficient-stock error is returned
