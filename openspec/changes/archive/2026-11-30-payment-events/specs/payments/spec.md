## MODIFIED Requirements

### Requirement: Gateway outcome is recorded

The system SHALL record the gateway's answer on the transaction and SHALL return the transaction in its resulting state: approved, declined or error become final; pending stays pending with the gateway's transaction id stored for later sync. A charge the gateway rejects SHALL become error. A charge whose result is unclear SHALL leave the transaction pending, because the gateway may have charged.

#### Scenario: Approved at charge

- **WHEN** the gateway answers the charge with approved
- **THEN** the transaction is approved and the effects of an approved transaction apply

#### Scenario: Declined at charge

- **WHEN** the gateway answers the charge with declined
- **THEN** the transaction is declined and the effects of a declined transaction apply

#### Scenario: Pending at charge

- **WHEN** the gateway answers the charge with pending
- **THEN** the transaction stays pending, stores the gateway transaction id, and stock stays reserved

#### Scenario: Charge rejected

- **WHEN** the gateway rejects the charge
- **THEN** the transaction becomes error, the effects of an error transaction apply, and the transaction is returned rather than a gateway error

#### Scenario: Gateway failure at charge

- **WHEN** the gateway cannot be reached, times out, or gives an answer that does not say whether it charged
- **THEN** the transaction is returned as pending without a gateway transaction id, its stock stays reserved and its delivery stays pending

#### Scenario: Retry after an unclear charge

- **WHEN** the same purchase is sent again with the same idempotency key after an unclear charge
- **THEN** the existing transaction is returned and the gateway is not charged again
