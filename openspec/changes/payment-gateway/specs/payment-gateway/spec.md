# Spec Delta

## Purpose

Defines how the backend talks to the payment gateway sandbox: how a charge is signed and sent, how a transaction's status is read and mapped to ours, how gateway failures are reported, and how the configuration keeps every call in the sandbox.

## ADDED Requirements

### Requirement: Charges are signed and sent with the private key

A charge SHALL be sent to the gateway's create-transaction endpoint, authenticated with the private key. It SHALL contain:

- the total in cents, currency `COP`, the customer email and the transaction's reference;
- a card payment method with the card token and installments;
- both acceptance tokens;
- an integrity signature: the SHA-256 hex digest of the reference, the amount in cents, the currency and the integrity secret, concatenated in that order with no separators.

#### Scenario: Signed charge

- **WHEN** a charge is sent for reference `ref-1`, 1150000 cents in COP
- **THEN** the request carries the private key as a bearer token and the signature equals the SHA-256 of `ref-11150000COP` followed by the integrity secret

#### Scenario: Charge answer

- **WHEN** the gateway accepts the charge
- **THEN** the gateway's transaction id and its status mapped to ours are returned

### Requirement: Gateway statuses map to transaction statuses

The gateway's PENDING, APPROVED, DECLINED and ERROR statuses SHALL map to the same transaction statuses. VOIDED SHALL map to DECLINED. Any other value SHALL be treated as a gateway failure.

#### Scenario: Voided

- **WHEN** the gateway reports a transaction as VOIDED
- **THEN** it is recorded as DECLINED

#### Scenario: Unknown status

- **WHEN** the gateway reports a status not in that list
- **THEN** a gateway error is returned

### Requirement: Status is read with the private key

The system SHALL read a transaction's status from the gateway by its gateway transaction id, authenticated with the private key.

#### Scenario: Status query

- **WHEN** the status of gateway transaction `g1` is requested
- **THEN** the gateway's get-transaction endpoint for `g1` is called with the private key, and the mapped status is returned

### Requirement: Gateway failures become gateway errors

An HTTP error status, a network failure, a request that exceeds the timeout, or a response without the expected id and status SHALL produce a gateway error. It SHALL never throw out of the adapter. Error reasons SHALL never contain the card token or any key.

#### Scenario: Rejected request

- **WHEN** the gateway answers a charge with HTTP 422
- **THEN** a gateway error is returned whose reason names the status code

#### Scenario: Unreachable or slow gateway

- **WHEN** the gateway cannot be reached or does not answer within the timeout
- **THEN** a gateway error is returned

#### Scenario: Unexpected body

- **WHEN** the gateway answers 201 with a body missing the transaction id or status
- **THEN** a gateway error is returned

### Requirement: Only sandbox credentials are accepted

The API SHALL refuse to start, naming the variable, when `PAYMENT_API_URL`, `PAYMENT_PRIVATE_KEY` or `PAYMENT_INTEGRITY_SECRET` is missing. It SHALL also refuse when a key has a production prefix (`prv_prod_`, `prod_integrity_`) or when the API host starts with `production.`.

#### Scenario: Production key

- **WHEN** the API starts with a private key starting with `prv_prod_`
- **THEN** startup fails with an error naming `PAYMENT_PRIVATE_KEY`

#### Scenario: Missing gateway setting

- **WHEN** the API starts without `PAYMENT_INTEGRITY_SECRET`
- **THEN** startup fails with an error naming `PAYMENT_INTEGRITY_SECRET`
