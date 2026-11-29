# Spec Delta

## MODIFIED Requirements

### Requirement: Sandbox failures become gateway errors without secrets

A network failure, a response slower than 10 seconds, a non-2xx response or a body without the fields that call expects (id and status, or the acceptance documents) SHALL produce a gateway error. Neither the error nor any log SHALL include the card token, the keys or the integrity secret.

#### Scenario: Rejected request

- **WHEN** the gateway answers the charge with status 422
- **THEN** a gateway error is returned whose reason mentions the HTTP status and not the card token or keys

#### Scenario: Unreachable gateway

- **WHEN** the request fails at the network level or times out
- **THEN** a gateway error is returned

#### Scenario: Unexpected body

- **WHEN** the gateway answers 201 with a body missing the transaction id
- **THEN** a gateway error is returned

## ADDED Requirements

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
