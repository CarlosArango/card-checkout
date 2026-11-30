## MODIFIED Requirements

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

### Requirement: API documentation is public

The API SHALL serve an interactive OpenAPI UI at `/api/docs` and the OpenAPI JSON document at `/api/docs-json`. Every route, request body, header and response SHALL be described.

#### Scenario: OpenAPI document

- **WHEN** a client requests `/api/docs-json`
- **THEN** the response is an OpenAPI document listing all nine routes and the `Idempotency-Key` header
