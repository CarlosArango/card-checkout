## MODIFIED Requirements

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
