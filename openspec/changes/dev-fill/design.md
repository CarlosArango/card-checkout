# Design

## Context

- `__PAYMENT__.kind` is the build's gateway mode, `fake` or `sandbox`. A `sandbox` build fails unless the URL is a `sandbox.*` host and the key is a test key, so no build can charge real money.
- The deployed site is a `sandbox` build.
- The card values live only in `CheckoutForm`'s state. The delivery values live there too and are saved by `detailSaved` on blur.

## Goals / Non-Goals

**Goals:**

- One click, locally and on the deployed site.

**Non-Goals:**

- A general tool for development.

## Decisions

### Rendered by the form in the two test modes

`CheckoutForm` renders `TestDataButton` at the top of the form when the mode is `sandbox` or `fake`. The check names both modes, so a mode added later doesn't get the button by accident. On a click the form sets the card and the details in its state and dispatches `detailSaved` for each detail. The test data is a pure function of the date in `pages/checkout/testData.ts`.

Alternatives:

- **Only in the development server (`__DEV__`):** rejected by the user, who needs it on the deployed sandbox.
- **An environment variable:** rejected. The mode already says whether payments are tests.
- **Prefilled fields:** rejected. It would hide the empty form.

### Test data

- Card: 4242 4242 4242 4242, already in the README as an approved test card, with the name "Test Customer".
- Expiry: December of the next year, computed from the current date so it never expires.
- Delivery: made-up values that pass the form's rules, with an `example.com` email.

## Risks / Trade-offs

- [Anyone who opens the deployed site can complete a test purchase in a few clicks, and stock is limited] → They can already type the card from the README. No money moves, and the API's throttling stays.
- [Test data in a build that charges real money] → Such a build can't be made today, and the check names the two test modes.
