# http-api Specification

## Purpose

Defines the public HTTP interface of the backend: which routes exist and what they return, how requests are validated, how errors are reported, how card data is treated at the boundary, how the API is documented, which headers protect it, and how it is configured at startup.

## Requirements

### Requirement: Resources are exposed under a versioned path

The API SHALL serve these routes under `/api/v1`:

- `GET /products`;
- `GET /products/:id`;
- `GET /acceptance`;
- `GET /tokenization-key`;
- `POST /transactions`;
- `GET /transactions/:id`;
- `POST /payment-events`;
- `GET /customers/:id`;
- `GET /deliveries/:id`.

Each SHALL return JSON shaped as the shared contract types, except `POST /payment-events`, which the gateway calls and which returns an empty body. Money SHALL always be in integer cents.

#### Scenario: List products

- **WHEN** a client requests `GET /api/v1/products`
- **THEN** the response is 200 with every product, each with its stock

#### Scenario: Get a product

- **WHEN** a client requests `GET /api/v1/products/:id` for an existing product
- **THEN** the response is 200 with the product, the base fee, the delivery fee and the total

#### Scenario: Create a transaction

- **WHEN** a client sends a valid `POST /api/v1/transactions` with an `Idempotency-Key` header
- **THEN** the response is 201 with the transaction's id, reference, status, totals, card brand and last four digits

#### Scenario: Get a transaction, customer or delivery

- **WHEN** a client requests an existing transaction, customer or delivery by id
- **THEN** the response is 200 with that resource

#### Scenario: Get the acceptance documents

- **WHEN** a client requests `GET /api/v1/acceptance`
- **THEN** the response is 200 with the terms and the personal-data documents, each with its token and `https` link

#### Scenario: Get the tokenization key

- **WHEN** a client requests `GET /api/v1/tokenization-key` in sandbox mode
- **THEN** the response is 200 with the gateway's public encryption key and `Cache-Control: no-store`

### Requirement: Domain errors map to HTTP status codes

A failed request SHALL return its error's status code, with a JSON body holding the status code, a human-readable message and a `code` equal to the error type:

- `ProductNotFound`, `TransactionNotFound`, `CustomerNotFound` and `DeliveryNotFound` map to 404;
- `InsufficientStock` and `InvalidStatusTransition` map to 409;
- `EventRejected` maps to 401;
- `GatewayError` maps to 502.

An unexpected failure SHALL return 500. Neither 500 nor 502 SHALL include internal or gateway details.

#### Scenario: Unknown resource

- **WHEN** a client requests a product, transaction, customer or delivery by a well-formed id that does not exist
- **THEN** the response is 404 with the matching not-found code

#### Scenario: Out of stock

- **WHEN** a client creates a transaction for a product with no stock left
- **THEN** the response is 409 with code `InsufficientStock`

#### Scenario: Unexpected failure

- **WHEN** handling a request throws an unexpected error
- **THEN** the response is 500 and the body contains no stack trace, SQL or error details

#### Scenario: Gateway failure while getting the documents

- **WHEN** a client requests the acceptance documents and the gateway fails
- **THEN** the response is 502 with code `GatewayError` and no gateway details

#### Scenario: Gateway failure while getting the tokenization key

- **WHEN** a client requests the tokenization key and the gateway fails, or the API is in fake mode
- **THEN** the response is 502 with code `GatewayError` and no gateway details

### Requirement: Requests are validated at the boundary

The API SHALL reject a request with 400 before it reaches a use case in any of these cases (event bodies excepted):

- a path id is not a UUID;
- the `Idempotency-Key` header is missing or not a UUID;
- the body has unknown fields;
- a required field is missing or out of range.

The quantity SHALL be exactly 1, the card's last four SHALL be four digits, and installments SHALL be an integer from 1 to 36. Customer emails SHALL be trimmed and lowercased before use.

#### Scenario: Malformed id

- **WHEN** a client requests `GET /api/v1/products/not-a-uuid`
- **THEN** the response is 400

#### Scenario: Missing idempotency key

- **WHEN** a client sends `POST /api/v1/transactions` without an `Idempotency-Key` header
- **THEN** the response is 400 and no transaction is recorded

#### Scenario: Unknown or invalid fields

- **WHEN** the body has an unknown field, a quantity other than 1, or a last four that is not four digits
- **THEN** the response is 400 and no transaction is recorded

#### Scenario: Email casing

- **WHEN** two purchases use the same email with different casing or surrounding spaces
- **THEN** both are recorded for the same customer

#### Scenario: Event body

- **WHEN** a genuine payment event has fields this API does not define
- **THEN** the response is not 400, because its body is checked as a payment event instead

### Requirement: Card token only passes through the API

The API SHALL accept only the card token, brand and last four digits. It SHALL pass the token to the payment gateway, and SHALL never store it, return it, include it in an error message or use a real-looking token in the API documentation. A card number or CVC in the body SHALL be rejected as an unknown field.

#### Scenario: Token not echoed

- **WHEN** a transaction is created with a card token
- **THEN** neither the response nor the stored transaction contains the token

#### Scenario: Token not echoed on validation failure

- **WHEN** a request with a card token fails validation
- **THEN** the 400 response body does not contain the token

#### Scenario: Card number sent

- **WHEN** a client sends a card number or CVC in the body
- **THEN** the response is 400

### Requirement: API documentation is public

The API SHALL serve an interactive OpenAPI UI at `/api/docs` and the OpenAPI JSON document at `/api/docs-json`. Every route, request body, header and response SHALL be described.

#### Scenario: OpenAPI document

- **WHEN** a client requests `/api/docs-json`
- **THEN** the response is an OpenAPI document listing all nine routes and the `Idempotency-Key` header

### Requirement: Responses carry security headers and restricted CORS

Every response SHALL include standard security headers (at least `X-Content-Type-Options: nosniff`, a frame-blocking policy and no `X-Powered-By`). When `CORS_ORIGIN` is set, CORS SHALL allow only that origin and the `Content-Type` and `Idempotency-Key` request headers. When it is not set, the API SHALL send no CORS headers, so only same-origin pages can call it.

#### Scenario: Security headers

- **WHEN** a client calls any route
- **THEN** the response has `X-Content-Type-Options: nosniff` and no `X-Powered-By` header

#### Scenario: Allowed origin

- **WHEN** a preflight request comes from the configured origin asking for `Idempotency-Key`
- **THEN** the response allows that origin and header

#### Scenario: Other origin

- **WHEN** a request comes from any other origin
- **THEN** the response does not allow it

#### Scenario: No origin configured

- **WHEN** `CORS_ORIGIN` is not set and a request comes from any origin
- **THEN** the response has no `Access-Control-Allow-Origin` header

### Requirement: Configuration is validated at startup

The API SHALL read its configuration from environment variables and SHALL refuse to start, with a message naming the variable, when one of these is missing or invalid: `DATABASE_URL`, `BASE_FEE_IN_CENTS` or `DELIVERY_FEE_IN_CENTS`. The fees SHALL be non-negative integers. `CORS_ORIGIN` is optional, but when set it SHALL be a valid `http` or `https` URL.

#### Scenario: Missing variable

- **WHEN** the API starts without `DATABASE_URL`
- **THEN** startup fails with an error naming `DATABASE_URL`

#### Scenario: Invalid fee

- **WHEN** `BASE_FEE_IN_CENTS` is not a non-negative integer
- **THEN** startup fails with an error naming `BASE_FEE_IN_CENTS`

#### Scenario: Invalid CORS origin

- **WHEN** `CORS_ORIGIN` is set to something that is not an `http` or `https` URL
- **THEN** startup fails with an error naming `CORS_ORIGIN`

### Requirement: Purchases carry both acceptance tokens

`POST /transactions` SHALL require `acceptanceToken` (terms) and `personalDataAuthToken` (personal-data authorization), each a non-empty string of at most 512 characters. Both SHALL be forwarded to the gateway and SHALL never be stored or included in a transaction response or an error.

#### Scenario: Missing personal-data authorization

- **WHEN** a client creates a transaction without `personalDataAuthToken`
- **THEN** the response is 400 and no transaction is recorded
