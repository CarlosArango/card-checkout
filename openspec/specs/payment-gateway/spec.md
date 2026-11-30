# payment-gateway Specification

## Purpose

Defines how the backend's payment gateway decides charge outcomes and reports transaction statuses. Until the real sandbox adapter lands, a fake gateway mirrors the sandbox test cards, so the purchase flow can be built and tested end to end.

## Requirements

### Requirement: Fake charges follow the sandbox test cards

The fake gateway SHALL read the card's last four digits from a card token of the form `tok_fake_<last4>_<suffix>`. The charge's final status SHALL be:

- APPROVED for last four `4242`;
- DECLINED for last four `1111`;
- ERROR for any other four digits.

A card token in any other format SHALL be a rejected charge.

#### Scenario: Approved card

- **WHEN** a charge is made with token `tok_fake_4242_abc`
- **THEN** the transaction's final status is APPROVED

#### Scenario: Declined card

- **WHEN** a charge is made with token `tok_fake_1111_abc`
- **THEN** the transaction's final status is DECLINED

#### Scenario: Other card

- **WHEN** a charge is made with token `tok_fake_0000_abc`
- **THEN** the transaction's final status is ERROR

#### Scenario: Unrecognized token

- **WHEN** a charge is made with a token that does not match `tok_fake_<four digits>_<suffix>`
- **THEN** the charge is rejected

### Requirement: Fake charges resolve on the first status read

A fake charge SHALL answer PENDING with a new gateway transaction id that encodes its final status. A status read for that id SHALL return the final status. The fake SHALL keep no state between calls.

#### Scenario: Pending then final

- **WHEN** an approved-card charge answers PENDING with id `g1`, and the status of `g1` is then read
- **THEN** the status read returns APPROVED

#### Scenario: Unknown id

- **WHEN** the status of an id the fake did not issue is read
- **THEN** a gateway error is returned and the transaction stays PENDING

### Requirement: The gateway adapter is chosen at startup

The API SHALL read `PAYMENT_GATEWAY`, which SHALL be `fake` or `sandbox` and SHALL default to `fake` when unset. With `sandbox`, the API SHALL refuse to start, with a message naming the variable, when `PAYMENT_API_URL`, `PAYMENT_PUBLIC_KEY`, `PAYMENT_PRIVATE_KEY`, `PAYMENT_INTEGRITY_SECRET` or `PAYMENT_EVENTS_SECRET` is missing.

#### Scenario: Default

- **WHEN** the API starts without `PAYMENT_GATEWAY`
- **THEN** charges go through the fake gateway

#### Scenario: Sandbox selected

- **WHEN** the API starts with `PAYMENT_GATEWAY=sandbox` and all five payment variables set
- **THEN** charges go through the sandbox adapter

#### Scenario: Missing key

- **WHEN** the API starts with `PAYMENT_GATEWAY=sandbox` and no `PAYMENT_PRIVATE_KEY`
- **THEN** startup fails with an error naming `PAYMENT_PRIVATE_KEY`

#### Scenario: Unknown adapter

- **WHEN** the API starts with `PAYMENT_GATEWAY=live`
- **THEN** startup fails with an error naming `PAYMENT_GATEWAY`

#### Scenario: Missing events secret

- **WHEN** the API starts with `PAYMENT_GATEWAY=sandbox` and no `PAYMENT_EVENTS_SECRET`
- **THEN** startup fails with an error naming `PAYMENT_EVENTS_SECRET`

### Requirement: Only sandbox credentials are accepted

With the sandbox adapter, the API SHALL refuse to start when a key or secret is not a test one, or when `PAYMENT_API_URL` is not an `https` URL whose hostname starts with `sandbox.`. Test keys start with `pub_test_`, `prv_test_`, `test_integrity_` and `test_events_`.

#### Scenario: Production key

- **WHEN** `PAYMENT_PRIVATE_KEY` starts with `prv_prod_`
- **THEN** startup fails with an error naming `PAYMENT_PRIVATE_KEY` and saying only sandbox keys are allowed

#### Scenario: Production URL

- **WHEN** `PAYMENT_API_URL` is `https://production.example.co/v1`
- **THEN** startup fails with an error naming `PAYMENT_API_URL`

#### Scenario: Production events secret

- **WHEN** `PAYMENT_EVENTS_SECRET` starts with `prod_events_`
- **THEN** startup fails with an error naming `PAYMENT_EVENTS_SECRET` and not its value

### Requirement: Sandbox charges are signed and authenticated

A sandbox charge SHALL send one request authenticated with the private key, carrying the amount in cents, the currency, the customer email, the reference, the card token and installments, both acceptance tokens, and an integrity signature equal to the hex SHA-256 of reference, amount in cents, currency and integrity secret concatenated in that order.

#### Scenario: Signature

- **WHEN** a charge is made with reference `ref-1`, amount `1150000`, currency `COP` and integrity secret `secret`
- **THEN** the request's signature is the SHA-256 hex of `ref-11150000COPsecret`

#### Scenario: Request

- **WHEN** a charge is made
- **THEN** exactly one request is sent to the gateway's transactions endpoint, with the private key as a bearer token and the card token, installments, both acceptance tokens, email and reference in the body

#### Scenario: Accepted charge

- **WHEN** the gateway answers the charge with id `g1` and status `PENDING`
- **THEN** the adapter returns gateway id `g1` and status PENDING

### Requirement: Sandbox statuses map to transaction statuses

A sandbox status read SHALL query the gateway transaction by id and SHALL map `PENDING`, `APPROVED`, `DECLINED` and `ERROR` to the same transaction status, and `VOIDED` to DECLINED. Any other status in a status read SHALL be a gateway error. Any other status in the answer to a charge SHALL be PENDING, keeping the gateway id.

#### Scenario: Approved

- **WHEN** the gateway reports transaction `g1` as `APPROVED`
- **THEN** the status read returns APPROVED

#### Scenario: Voided

- **WHEN** the gateway reports transaction `g1` as `VOIDED`
- **THEN** the status read returns DECLINED

#### Scenario: Unknown status

- **WHEN** the gateway reports a status outside that list
- **THEN** a gateway error is returned

#### Scenario: Unknown status at charge

- **WHEN** the gateway answers a charge with id `g1` and a status outside that list
- **THEN** the adapter returns gateway id `g1` and status PENDING

### Requirement: Sandbox failures become gateway errors without secrets

A network failure, a response slower than 10 seconds, a non-2xx response or a body without the fields that call expects (id and status, or the acceptance documents) SHALL produce a gateway error, except that a charge answered with a 4xx other than 408 SHALL be a rejected charge. Neither the rejection, the error nor any log SHALL include the card token, the keys, the integrity secret or the events secret.

#### Scenario: Rejected request

- **WHEN** the gateway answers the charge with status 422
- **THEN** the charge is rejected, with a reason that mentions the HTTP status and not the card token or keys

#### Scenario: Unreachable gateway

- **WHEN** the request fails at the network level or times out
- **THEN** a gateway error is returned

#### Scenario: Unexpected body

- **WHEN** the gateway answers 201 with a body missing the transaction id
- **THEN** a gateway error is returned

#### Scenario: Unclear answers

- **WHEN** the gateway answers the charge with 408, 500 or 503
- **THEN** a gateway error is returned and not a rejection

### Requirement: Live sandbox test is opt-in

The test suite SHALL include an end-to-end sandbox test that charges the sandbox's approved and declined test cards through the adapter, and SHALL skip it unless `PAYMENT_SANDBOX_TESTS=1`. When it is enabled without valid sandbox settings, it SHALL fail with the configuration error naming the missing or invalid variable.

#### Scenario: Skipped by default

- **WHEN** the tests run without `PAYMENT_SANDBOX_TESTS=1`
- **THEN** the live sandbox test is skipped and makes no network call

#### Scenario: Enabled without keys

- **WHEN** the live test runs with `PAYMENT_SANDBOX_TESTS=1` and no `PAYMENT_API_URL`
- **THEN** it fails with an error naming `PAYMENT_API_URL`

#### Scenario: Approved and declined cards

- **WHEN** the live test runs with sandbox keys
- **THEN** the approved test card ends APPROVED and the declined test card ends DECLINED

### Requirement: Acceptance documents come from the gateway

The payment gateway SHALL return the terms and the personal-data authorization documents, each with its acceptance token and its link. In `fake` mode they SHALL be fixed values, without any request. In `sandbox` mode they SHALL come from the gateway's merchant information endpoint, within 10 seconds, sending the public key in the `x-merchant-public-key` header and never the private key.

#### Scenario: Fake documents

- **WHEN** the documents are requested in fake mode
- **THEN** both tokens and `https` links are returned and no request is made

#### Scenario: Sandbox documents

- **WHEN** the documents are requested in sandbox mode and the gateway answers with both
- **THEN** one request carries the public key in its header and no private key, and both tokens and links are returned

### Requirement: Unusable acceptance documents are a gateway error

A failed or rejected request, a missing token, a token longer than 512 characters or a link that is not `https` SHALL be a gateway error whose reason has no request or response content.

#### Scenario: Unusable answer

- **WHEN** the gateway is unreachable, times out, answers 401 or 422, or answers with a missing token, a 513-character token or an `http` link
- **THEN** a gateway error is returned and its reason contains neither the key nor the answer

### Requirement: The encryption key comes from the gateway

In `sandbox` mode the payment gateway SHALL return the gateway's public encryption key unchanged, read with the public key and never the private key, within 10 seconds. A failed or rejected request, or a key that is missing, empty or longer than 4096 characters, SHALL be a gateway error whose reason has no request or response content. In `fake` mode there is no key: it SHALL be a gateway error, without any request.

#### Scenario: Sandbox key

- **WHEN** the key is requested in sandbox mode and the gateway answers with a PEM that has spaces instead of line breaks
- **THEN** one request carries the public key and no private key, and that same text is returned

#### Scenario: Unusable key

- **WHEN** the gateway answers 401 or 500, a body without a key, or a key longer than 4096 characters
- **THEN** a gateway error is returned whose reason contains neither the key nor the answer

#### Scenario: Unreachable gateway

- **WHEN** the key request fails at the network level or times out
- **THEN** a gateway error is returned

#### Scenario: Fake mode

- **WHEN** the key is requested in fake mode
- **THEN** a gateway error is returned and no request is made
