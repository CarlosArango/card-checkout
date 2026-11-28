## MODIFIED Requirements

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
