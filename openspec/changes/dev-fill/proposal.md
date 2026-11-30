# Proposal

## Why

Trying the purchase flow by hand means typing eleven fields every time, and again after every return to the form, because the card is never kept.

## What Changes

- In the development server, the "Card and delivery" form shows a "Fill with test data" button. One click fills the card and the delivery sections with valid test data.
- Production builds don't contain the button or its data.
- The README mentions it.

### Out of scope

- The deployed site, in any gateway mode.
- Choosing between the approved, declined and error cards.
- Installments, the terms checkboxes of the summary, and submitting the form.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `checkout`: the form can be filled with test data in development.

## Impact

- `apps/frontend/src/pages/checkout/`: a small component, its test data, and one line in the form.
- No API, dependency, infrastructure or data change.
