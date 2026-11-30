# Tasks

## 1. API

- [x] 1.1 Add `getTokenizationKey` to the payment gateway port and to the sandbox and fake adapters. Tests: the request's path and header and no private key, a key with spaces returned unchanged, unusable answers, unreachable gateway, and the fake's error.
- [x] 1.2 Add the `GetTokenizationKey` use case, `GET /tokenization-key`, its DTO and contract type. Tests: 200 with `no-store`, 502 without details, and nine routes in the OpenAPI document.

## 2. Browser

- [x] 2.1 Make `sandboxTokenizer` get the key from the API. Tests: the API request has no card data, `Authorization` header or body; the card request is unchanged; a key with spaces encrypts; 502, network failure, timeout and cancellation.

## 3. Docs and verification

- [x] 3.1 Update `docs/architecture.md` and the README. Verify: lint, format, types, tests above the coverage threshold, frontend build, synth and strict validation pass.
- [x] 3.2 Run the built frontend in a real browser against the built API on localhost with a gateway stub that omits CORS headers on the key endpoint. Verify: the key arrives, the stub receives only the encrypted payload, and the API receives no card number or CVC.
