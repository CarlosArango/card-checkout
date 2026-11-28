# transaction-lifecycle Specification

## Purpose

Defines which status changes a transaction may go through, how a pending transaction is brought up to date with the gateway, and what each final status does to the reserved stock and the delivery.

## Requirements

### Requirement: Allowed status transitions

A transaction SHALL start as pending and SHALL move only from pending to approved, declined or error. Any transition out of a final status SHALL be rejected with an invalid-status-transition error.

#### Scenario: Pending to final

- **WHEN** a pending transaction is resolved as approved, declined or error
- **THEN** its status becomes that final status

#### Scenario: Final status is immutable

- **WHEN** an approved, declined or error transaction is resolved to any status
- **THEN** an invalid-status-transition error is returned and the transaction is unchanged

#### Scenario: Pending stays pending

- **WHEN** a pending transaction is resolved as pending
- **THEN** it stays pending and no stock or delivery effect applies

### Requirement: Effects of an approved transaction

When a transaction becomes approved, the system SHALL keep the reserved stock as sold and SHALL mark its delivery as assigned, together with the status change as one atomic unit.

#### Scenario: Approval

- **WHEN** a pending transaction becomes approved
- **THEN** the product's stock is not changed again and the delivery is assigned

### Requirement: Effects of a declined or error transaction

When a transaction becomes declined or error, the system SHALL return the reserved quantity to the product's stock and SHALL mark its delivery as cancelled, together with the status change as one atomic unit.

#### Scenario: Decline releases stock

- **WHEN** a pending transaction for quantity 1 becomes declined
- **THEN** the product's available stock increases by 1 and the delivery is cancelled

#### Scenario: Error releases stock

- **WHEN** a pending transaction for quantity 1 becomes error
- **THEN** the product's available stock increases by 1 and the delivery is cancelled

### Requirement: Get a transaction, syncing it if pending

Getting a transaction by id SHALL return it in its current state; if it is pending and has a gateway transaction id, the system SHALL first ask the gateway for its status and record any final status. This is the only place that queries the gateway for status.

#### Scenario: Final transaction

- **WHEN** an approved, declined or error transaction is requested
- **THEN** it is returned as stored and the gateway is not called

#### Scenario: Pending becomes final

- **WHEN** a pending transaction is requested and the gateway reports it approved
- **THEN** the transaction is approved, the effects of approval apply, and the approved transaction is returned

#### Scenario: Still pending at the gateway

- **WHEN** a pending transaction is requested and the gateway reports it still pending
- **THEN** the pending transaction is returned unchanged

#### Scenario: Gateway unavailable during sync

- **WHEN** a pending transaction is requested and the gateway status query fails
- **THEN** the pending transaction is returned unchanged, so the client can keep polling

#### Scenario: Pending without gateway id

- **WHEN** a pending transaction without a gateway transaction id is requested
- **THEN** it is returned unchanged and the gateway is not called

#### Scenario: Unknown transaction

- **WHEN** a transaction is requested by an id that does not exist
- **THEN** a transaction-not-found error is returned
