## ADDED Requirements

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
