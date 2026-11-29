# Spec Delta

## ADDED Requirements

### Requirement: Frontend and API deploy with the same gateway mode

The deploy workflow SHALL build the frontend with the same gateway mode it deploys the API with, both from the `PAYMENT_GATEWAY` repository variable (`fake` by default), and SHALL pass the sandbox URL and public key to the frontend build from repository secrets.

#### Scenario: Same source

- **WHEN** the deploy workflow file is inspected
- **THEN** the frontend build's `VITE_PAYMENT_GATEWAY` and the API's `PAYMENT_GATEWAY` come from the same expression
