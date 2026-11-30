## MODIFIED Requirements

### Requirement: Get a transaction, syncing it if pending

Getting a transaction by id SHALL return it in its current state; if it is pending and has a gateway transaction id, the system SHALL first ask the gateway for its status and record any final status. Apart from confirming a payment event, this is the only place that queries the gateway for status.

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
