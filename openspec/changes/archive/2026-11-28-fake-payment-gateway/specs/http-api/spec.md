# Spec Delta

## ADDED Requirements

### Requirement: Purchases carry both acceptance tokens

`POST /transactions` SHALL require `acceptanceToken` (terms) and `personalDataAuthToken` (personal-data authorization), each a non-empty string of at most 512 characters. Both SHALL be forwarded to the gateway and SHALL never be stored or returned.

#### Scenario: Missing personal-data authorization

- **WHEN** a client creates a transaction without `personalDataAuthToken`
- **THEN** the response is 400 and no transaction is recorded
