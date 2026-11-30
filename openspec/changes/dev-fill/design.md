# Design

## Context

- `__DEV__` is already defined by `vite.config.ts`: true in the development server, false in builds. Jest sets it to false.
- The card values live only in `CheckoutForm`'s state. The delivery values live there too and are saved by `detailSaved` on blur.

## Goals / Non-Goals

**Goals:**

- One click, with nothing of it in the deployed bundle.

**Non-Goals:**

- A general tool for development.

## Decisions

### Rendered by the form behind `__DEV__`

`CheckoutForm` renders `{__DEV__ && <DevFill onFill={…} />}` at the top of the form. On a click it sets the card and the details in its state and dispatches `detailSaved` for each detail. `DevFill` and the data live in `pages/checkout/dev/`. Because the flag is a constant, the build drops both.

Alternatives:

- **An environment variable:** rejected. It could be switched on in a deploy by mistake, and `__DEV__` already exists.
- **Prefilled fields in development:** rejected. It would hide the empty form, and the real one would be tested less.

### Test data

- Card: 4242 4242 4242 4242, already in the README as the approved card of `fake` mode, with the name "Test Customer".
- Expiry: December of the next year, computed from the current date so it never expires.
- Delivery: made-up values that pass the form's rules, with an `example.com` email.

## Risks / Trade-offs

- [Test data reaches production] → The apply step builds in both gateway modes and searches the bundles for the button's text and the test values.
- [In `sandbox` mode the button sends the test card to the gateway's sandbox when the customer continues] → That is what typing it does. Builds only accept `sandbox.*` hosts.
