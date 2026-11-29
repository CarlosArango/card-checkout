# Spec Delta

## ADDED Requirements

### Requirement: The frontend's payment gateway mode is explicit

The frontend SHALL read `VITE_PAYMENT_GATEWAY` from the root `.env`: `fake` (the default, needing no keys) or `sandbox`. The dev server and the build SHALL stop with an error naming the variable when the mode is unknown or, in `sandbox` mode, when `VITE_PAYMENT_API_URL` is not an `https` URL on a `sandbox.*` host or `VITE_PAYMENT_PUBLIC_KEY` does not start with `pub_test_`. Errors SHALL NOT include the values.

#### Scenario: Default

- **WHEN** the mode is unset or empty
- **THEN** the app uses the fake tokenizer and needs no gateway variables

#### Scenario: Production values

- **WHEN** the mode is `sandbox` and the URL host starts with `production.` or the key starts with `pub_prod_`
- **THEN** the build fails with an error that names the variable and not its value

#### Scenario: Unknown mode

- **WHEN** the mode is `live`
- **THEN** the build fails with an error that names `VITE_PAYMENT_GATEWAY`
