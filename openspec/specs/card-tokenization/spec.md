# card-tokenization Specification

## Purpose

Defines how the browser turns a card into a payment gateway token, with a fake for keyless use and an encrypted sandbox mode, without exposing card data to our API, logs or errors.

## Requirements

### Requirement: Fake mode tokenizes locally

In `fake` mode the app SHALL produce a token shaped `tok_fake_<last4>_<random>`, which the API's fake gateway accepts, without any network request.

#### Scenario: Fake token

- **WHEN** the card 4242 4242 4242 4242 is tokenized in fake mode
- **THEN** the token matches `^tok_fake_(\d{4})_\S+$` with last four 4242, and no request is made

### Requirement: Sandbox mode sends the card encrypted

In `sandbox` mode the app SHALL get the gateway's public encryption key from our API's `GET /tokenization-key`, because browsers can't read it from the gateway, encrypt the card as a compact JWE (RSA-OAEP-256, A256GCM) and send only that payload to the gateway's card token endpoint with the public key as a bearer token. It SHALL return the token id from the answer. The card SHALL never be sent to our API or unencrypted.

#### Scenario: Encrypted payload

- **WHEN** a card is tokenized against a gateway stub whose key pair the test generated
- **THEN** the request body holds only `payload`, and decrypting it with the private key gives the number, CVC, two-digit month, two-digit year and card holder

#### Scenario: No plain card data on the wire

- **WHEN** a card is tokenized in sandbox mode
- **THEN** no request URL, header or body contains the card number, and the only request to our API is the one for the key, with no body and no `Authorization` header

#### Scenario: Key with spaces

- **WHEN** the key is a PEM with spaces instead of line breaks
- **THEN** the card is encrypted with it

### Requirement: Failures are reported by kind only

Tokenization SHALL end in a token or one failure kind: `rejected` when the token endpoint answers 422, `network` when a request cannot complete or exceeds 10 seconds in total, and `unavailable` for anything else, including an unexpected body or a failed encryption. Failures SHALL carry no request or response content, and nothing SHALL be logged.

#### Scenario: Rejected card

- **WHEN** the token endpoint answers 422
- **THEN** the result is `rejected`

#### Scenario: Timeout

- **WHEN** the API and the gateway do not answer within 10 seconds in total
- **THEN** the result is `network`

#### Scenario: Wrong key or unexpected body

- **WHEN** the gateway answers 401, 500 or a body without a token id, or our API answers 502 or a body without a key
- **THEN** the result is `unavailable`

#### Scenario: Nothing logged

- **WHEN** any of these failures happens
- **THEN** the console is not written to and the result contains no card data
