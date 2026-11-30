# Proposal

## Why

Three details of the purchase flow differ from the business process it implements: the units available must always be shown, the button must say "Pay with credit card", and the customer must be redirected to the product, with its updated stock, after seeing the result.

## What Changes

- The store and product pages show the units of every product: "N available" above 5 units, and "Only N left" or "Sold out" as today.
- The product page's button says "Pay with credit card".
- After a payment, once its result is final, the status page returns to the product by itself after 10 seconds. It says so, and the customer can stay on the page or leave earlier.

### Out of scope

- When the stock is reserved, the summary, and the API.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `storefront`: the stock label and the button's text.
- `payment-status`: the redirect after the result.

## Impact

- `apps/frontend/src/domain/stock/`, its label used by the store and product pages.
- `apps/frontend/src/pages/` (product, checkout's `usePayment`, transaction-status), their tests and the README.
- No API, dependency, infrastructure or stored data change.
