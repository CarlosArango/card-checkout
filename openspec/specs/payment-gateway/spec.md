# payment-gateway Specification

## Purpose

Defines how the backend's payment gateway decides charge outcomes and reports transaction statuses. Until the real sandbox adapter lands, a fake gateway mirrors the sandbox test cards, so the purchase flow can be built and tested end to end.

## Requirements

### Requirement: Fake charges follow the sandbox test cards

The fake gateway SHALL read the card's last four digits from a card token of the form `tok_fake_<last4>_<suffix>`. The charge's final status SHALL be:

- APPROVED for last four `4242`;
- DECLINED for last four `1111`;
- ERROR for any other four digits.

A card token in any other format SHALL produce a gateway error.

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
- **THEN** a gateway error is returned

### Requirement: Fake charges resolve on the first status read

A fake charge SHALL answer PENDING with a new gateway transaction id that encodes its final status. A status read for that id SHALL return the final status. The fake SHALL keep no state between calls.

#### Scenario: Pending then final

- **WHEN** an approved-card charge answers PENDING with id `g1`, and the status of `g1` is then read
- **THEN** the status read returns APPROVED

#### Scenario: Unknown id

- **WHEN** the status of an id the fake did not issue is read
- **THEN** a gateway error is returned and the transaction stays PENDING
