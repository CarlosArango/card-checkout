# Design

## Context

- Measured on the deployed site: 1228 px of form for 450 px of view at 375×667, and 359 px at 320×568, with 4 of 11 fields in view and no hint on any of them. Content doesn't overflow sideways.
- `useFieldErrors` validates on blur, and `Field` already renders hints tied to its input.
- Card values stay in `CheckoutForm`'s state. The details' shape and the API's rules don't change.
- "Press outside closes" is a behavior of `Modal`, not of a spec, and every modal shares it.

## Goals / Non-Goals

**Goals:**

- The customer knows what to type, what is left and what went wrong, and doesn't lose the card by accident.

**Non-Goals:**

- A new look: tokens, components and colors stay.

## Decisions

- **One page with three groups.** Alternative: a step for each group, rejected because a wizard adds taps and the summary already is a second step.
- **No error for a blank field on blur.** Passing through a field isn't a mistake, and Continue still catches it. `useFieldErrors` skips blank values on blur; the rest of its behavior stays.
- **Two messages for each rule,** missing and wrong, in the validators. The accepted values are exactly the same.
- **The number of fields to fix** is shown above Continue, in the dialog's fixed footer, so it is in view anywhere in the form. `CheckoutForm` reports it to the page, which also owns Continue.
- **`Modal` gets `closeOnOutsidePress`, true by default.** Only the checkout form sets it to false.
- **City and postal code** share a row from 360 px, with the long "Department or region" label on its own row.

## Risks / Trade-offs

- [Hints make the form longer] → Only for fields whose format isn't obvious, and the city and postal code row gives space back. The content's height is measured again at 320 and 375 px.
- [Contact and delivery are read in another order than before] → Autocomplete values and focus order follow the new order, and the first invalid field is still the first on screen.
- [It touches the same file as `dev-fill`] → They are applied one after the other, and the second is rebased.
