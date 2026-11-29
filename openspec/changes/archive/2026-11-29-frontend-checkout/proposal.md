# Proposal

## Why

Pay with card opens a placeholder, so nobody can buy anything yet. Step 2 of the purchase flow needs a card and delivery form that turns the card into a gateway token in the browser, without the card number or CVC reaching our API, and that survives a page refresh.

## What Changes

- **Card and delivery form:** replaces the placeholder in the checkout modal. One form with two sections (card, delivery), a brand mark detected while typing, installments, and validation on blur.
- **Tokenization:** the browser tokenizes the card and keeps the token only in memory.
  - `fake` (default): builds `tok_fake_<last4>_<random>` locally, matching the backend's fake gateway. No keys or network.
  - `sandbox`: encrypts the card as a JWE with the gateway's public encryption key and sends it to the gateway's sandbox. The gateway's docs recommend encryption by default.
- **Explicit mode:** `VITE_PAYMENT_GATEWAY` picks `fake` or `sandbox`. A `sandbox` build fails unless the URL is an `https` `sandbox.*` host and the key starts with `pub_test_`, like the backend's guard.
- **Progress survives a refresh:** contact, delivery and installments, plus the card's brand and last four digits, are stored in a versioned `localStorage` entry. The card itself is not.
- **Refresh after tokenizing:** the token is gone, so the app returns to the form with the details filled in and asks for the card again.
- **Summary route:** registered with its guard and a placeholder, so a submitted form has a destination.
- **Sold-out products:** opening the checkout URL of a sold-out product returns to the product.
- **Deploy:** the workflow builds the frontend with the same gateway mode as the API.

**Out of scope (all in `frontend-summary-and-status`):**

- the summary's content, fees and total;
- fetching the two acceptance tokens, and the consent UI. They expire (the docs' sample lasts one hour) and are only used to pay, so fetching them at step 2 would risk stale tokens;
- `POST /transactions`, the idempotency key, the transaction id, status polling, and clearing the saved details after a purchase.

Also out of scope: running against the live sandbox (no keys yet), saved cards, a recipient different from the customer, quantity selection.

## Capabilities

### New Capabilities

- `checkout`: step 2 in the browser: the card and delivery form, its validation, moving to the summary, and what is kept across a refresh.
- `card-tokenization`: turning a card into a gateway token in the browser, in fake and sandbox modes, without exposing card data.

### Modified Capabilities

- `storefront`: opening the checkout URL of a sold-out product returns to the product.
- `local-dev-environment`: the frontend's gateway mode and its build-time guard.
- `cloud-deployment`: the deployed frontend and API use the same gateway mode.

## Impact

- **New dependency:** `jose` 6.2.18 (exact, in the catalog, no dependencies of its own), loaded only in sandbox mode.
- **Code:** `apps/frontend/src/{domain,infrastructure,state,pages/checkout,app}`, `ProductPage` (outlet context), `vite.config.ts`.
- **Config and CI:** `.env.example`, `.github/workflows/deploy.yml`. `ci.yml` needs no change, because the mode defaults to `fake`.
- **Docs:** `docs/architecture.md` (§4 state and routes, §5 gateway integration and variables) and the README.
- **Backend:** unchanged.
