# Proposal

## Why

Trying the purchase flow by hand means typing eleven fields every time, and again after every return to the form, because the card is never kept.

## What Changes

- The "Card and delivery" form shows a "Fill with test data" button. One click fills the card and the delivery sections with valid test data.
- It shows in the `sandbox` and `fake` modes, on the deployed site too. Neither mode charges real money, and the app has no other mode.
- The README mentions it.

### Out of scope

- Choosing between the approved, declined and error cards.
- Installments, the terms checkboxes of the summary, and submitting the form.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `checkout`: the form can be filled with test data in one click.

## Impact

- `apps/frontend/src/pages/checkout/`: a small component, its test data, and one line in the form.
- No API, dependency, infrastructure or data change.
