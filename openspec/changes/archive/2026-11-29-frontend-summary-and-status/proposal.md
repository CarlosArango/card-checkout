# Proposal

## Why

The checkout stops at a placeholder: the form tokenizes the card, but nobody can see what they will pay, pay it, or learn the result. Steps 3 to 5 (summary, final status, product with updated stock) complete the purchase flow.

## What Changes

- **Summary (step 3):** a backdrop over the product with the product, price, base fee, delivery fee and total, the card's last four digits and the delivery address. The two gateway documents are linked, each with its own checkbox, and Pay needs both.
- **Pay:** sends `POST /transactions` with an idempotency key saved before the request. Closing and Back are blocked until it ends. An unknown result is retried with the same key, so it can't charge twice.
- **Refresh while paying:** the token is gone, so the form says the payment could not be confirmed and asks for the card again. Paying with the saved key returns the first transaction, if it was recorded.
- **Final status (step 4):** `/transactions/:id` polls until the status is final and survives a refresh. An approved purchase clears the saved details. A declined or failed one offers to try again with a new key.
- **Back to the product (step 5):** the cached stock is dropped after paying and again on the final status.
- **API, total before paying:** `GET /products/:id` gains `totalInCents`, because totals are computed only in the backend.
- **API, acceptance documents:** a new `GET /acceptance` returns both acceptance tokens and their links. The gateway's documented endpoint can't be called from a browser (its CORS preflight rejects the header it requires), so the API calls it.
- **API, idempotent retry:** a retry that overlaps its own first attempt for the last unit returns that transaction instead of reporting no stock.
- **Design system:** a `Checkbox`.

**Out of scope:** finding a transaction by idempotency key without entering the card again, the gateway's webhook, reconciling a charge that timed out, a purchase history, receipts by email, quantity selection, the first AWS deploy, and running against the live sandbox with real keys (none yet).

## Capabilities

### New Capabilities

- `purchase-summary`: step 3 in the browser: what is shown before paying, accepting the gateway's documents, and sending the payment safely.
- `payment-status`: step 4 in the browser: following a transaction to its final status and returning to the product.

### Modified Capabilities

- `checkout`: the form says when a previous payment could not be confirmed, and what is saved across a refresh includes the payment attempt.
- `catalog`: one product comes with the total to pay.
- `http-api`: the acceptance route, and gateway failures there map to 502.
- `payment-gateway`: gets the acceptance documents, in fake and sandbox modes.
- `payments`: a retry overlapping its first attempt never reports insufficient stock.
- `design-system`: Checkbox.

## Impact

- **Frontend:** `pages/checkout`, a new `pages/transaction-status`, `state/checkout`, `infrastructure/{api,storage}`, `app/routes.tsx`, `ProductPage` (outlet context), test helpers.
- **Backend:** the payment gateway port and both adapters, two use cases (`GetAcceptance` new, `GetProduct`), `CreateAndPayTransaction`, a controller, presenters, DTOs.
- **Contracts:** `ProductDetailResponse.totalInCents` and `AcceptanceResponse`. Both are additions.
- **Docs:** `docs/architecture.md` (state, routes, polling, API table, gateway integration) and the README.
- **No new dependencies, migrations, secrets or infrastructure.** The sandbox adapter starts using the public key the API already requires.
