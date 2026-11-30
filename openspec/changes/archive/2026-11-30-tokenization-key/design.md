# Design

## Context

`GET /acceptance` already exists for the same reason: a gateway endpoint that browsers can't read. This change follows its path: port, adapter, use case, controller.

Checked against the live sandbox on 2026-11-30, from the deployed site's origin:

- The key endpoint answers 200, with or without the public key, and never sends `Access-Control-Allow-Origin`. A real browser blocks it.
- The card token endpoint answers the preflight and an empty payload (422) with `Access-Control-Allow-Origin: *`.
- The key is a 450-character PEM with spaces where line breaks usually go. `jose` imports it and encrypts with it. Node's `createPublicKey` rejects it.

## Decisions

### The API returns the key and never the other way around

The browser receives the key, encrypts and posts the card to the gateway, as today. The alternative of proxying the card token request would put card data in our API, even if encrypted, and is not needed.

### Passed through without parsing

The API checks that the key is a non-empty string of at most 4096 characters and returns it unchanged. It does not parse it: Node rejects the gateway's format. A key the browser can't import already ends as `unavailable`.

### No extra trust

The key comes from the origin that serves the page's code. Whoever could change the key could already change that code.

### Port and modes

`PaymentGateway.getTokenizationKey(): Promise<Result<string, GatewayError>>`. The sandbox adapter reads `/tokens/keys/tokenization` with the public key and the existing `send`. The fake has no key and returns a gateway error, so the route answers 502. Nothing asks for it in fake mode.

### Frontend

`sandboxTokenizer` makes the first request to the API's base URL (`__API_URL__`, as `createTransaction` does), without the `Authorization` header. The card token request does not change. The 10-second limit, cancellation and failure kinds stay the same: a 502 is `unavailable`, a request that can't complete is `network`.

### Not cached

The response has `Cache-Control: no-store`, so a key the gateway rotates takes effect at once. It costs one gateway call per submitted form.

## Risks / Trade-offs

- [The card token request has never succeeded with a real card from a browser, and stubs can't prove it] → a purchase with the approved test card on the deployed site, made by the user, is the acceptance test.
- [One more public route that calls the gateway] → same exposure as `GET /acceptance`, under the same API throttling.

## Migration Plan

One deploy updates the API first or the site first; during it a purchase in sandbox mode fails as it does now. Rollback is the previous commit.
