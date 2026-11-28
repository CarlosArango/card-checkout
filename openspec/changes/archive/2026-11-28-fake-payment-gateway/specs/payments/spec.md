# Spec Delta

## MODIFIED Requirements

### Requirement: Charge is sent after recording

After the pending purchase is recorded, the system SHALL charge the gateway once with:

- the transaction's reference, total and customer email;
- the card token and installments;
- the terms acceptance token and the personal-data authorization token.

#### Scenario: Charge request contents

- **WHEN** a pending purchase has been recorded
- **THEN** the gateway receives exactly one charge with that transaction's reference and total in cents

#### Scenario: Both acceptance tokens forwarded

- **WHEN** a purchase is created with a terms acceptance token and a personal-data authorization token
- **THEN** the charge carries both tokens unchanged
