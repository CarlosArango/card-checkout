# Proposal

## Why

In sandbox mode no purchase can be completed. The browser asks the gateway for its public encryption key, and the gateway answers 200 without the CORS header, so the browser blocks the answer and the form says that the gateway can't be reached. The card token endpoint does answer with that header. The tests missed it because they stub the gateway.

## What Changes

- New `GET /api/v1/tokenization-key`: the API reads the gateway's public encryption key and returns it.
- In sandbox mode the browser gets the key from that route. It still encrypts the card itself and sends it directly to the gateway: card number and CVC never reach our API.
- `docs/architecture.md` and the README state where the key comes from.

### Out of scope

- The card token request, which browsers can make.
- Fake mode, which needs no key.
- Caching the key, and any change to settings, database, security policy or AWS resources.
- Making the gateway's error reasons visible in the logs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-tokenization`: in sandbox mode the key comes from our API.
- `payment-gateway`: the gateway returns its public encryption key.
- `http-api`: one more route.

## Impact

- Backend: payment gateway port, both adapters, a use case, a controller and its DTO.
- `packages/contracts`: the response type.
- Frontend: `sandboxTokenizer`.
- No new dependency, migration or environment variable.
