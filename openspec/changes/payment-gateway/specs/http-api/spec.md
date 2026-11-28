# Spec Delta

## ADDED Requirements

### Requirement: Purchases carry both acceptance tokens

`POST /transactions` SHALL require `acceptanceToken` (terms) and `personalDataAuthToken` (personal-data authorization), each a non-empty string of at most 512 characters. Both SHALL be forwarded to the gateway and SHALL never be stored or returned.

#### Scenario: Missing personal-data authorization

- **WHEN** a client creates a transaction without `personalDataAuthToken`
- **THEN** the response is 400 and no transaction is recorded

## MODIFIED Requirements

### Requirement: Configuration is validated at startup

The API SHALL read its configuration from environment variables. It SHALL refuse to start, with a message naming the variable, when any of these is missing or invalid:

- `DATABASE_URL`;
- `BASE_FEE_IN_CENTS` and `DELIVERY_FEE_IN_CENTS`;
- `CORS_ORIGIN`;
- `PAYMENT_API_URL`, `PAYMENT_PRIVATE_KEY` and `PAYMENT_INTEGRITY_SECRET`.

The fees SHALL be non-negative integers.

#### Scenario: Missing variable

- **WHEN** the API starts without `DATABASE_URL`
- **THEN** startup fails with an error naming `DATABASE_URL`

#### Scenario: Invalid fee

- **WHEN** `BASE_FEE_IN_CENTS` is not a non-negative integer
- **THEN** startup fails with an error naming `BASE_FEE_IN_CENTS`
