# Proposal

## Why

The "Card and delivery" form is hard to fill in. On a 375×667 phone only 4 of its 11 fields are in view, in 1228 px of content with no sign of how much is left. No field has a hint, an empty field gets the same message as a wrong one, leaving a field empty on the way through marks it as an error, and a press outside the dialog closes it and loses the card.

## What Changes

- An introduction says where the customer is and what comes next: "Step 1 of 2. You'll see the total before you pay."
- Three short sections instead of two: Card, Contact (email, full name, phone) and Delivery (address, city, postal code, department or region). City and postal code share a row.
- A note in the card section says that the card number and CVC never reach our servers.
- Hints and examples where the format isn't obvious: card number, CVC, phone, address, postal code and installments.
- An empty field asks for the value, and a wrong one says what is wrong.
- Leaving an empty field shows no error. Continue still shows every error, with a message that says how many fields to fix.
- A press outside the dialog no longer closes the checkout form. The close button and Escape still do.

### Out of scope

- The fields, their rules, what is saved, and the payment itself.
- Splitting the form into more pages, and the summary page.
- Address autocomplete, saved cards, and copying the name on the card to the full name (the card holder must never be stored).
- The test data button (change `dev-fill`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `checkout`: the form's sections, guidance and errors, and how it closes.

## Impact

- `apps/frontend/src/pages/checkout/` (form, sections, validation messages) and one optional property each of the design system's `Modal` and `ChipGroup`.
- `docs/architecture.md`: the form has three sections.
- No API, dependency, infrastructure or stored data change.
