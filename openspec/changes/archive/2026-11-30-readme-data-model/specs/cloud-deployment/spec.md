# Spec Delta

## MODIFIED Requirements

### Requirement: One-time setup commands run as documented

The deployment guide (`docs/deployment.md`), linked from the README, SHALL document every command of the one-time setup with the context values it needs, starting from a checkout with its dependencies installed and a root `.env`.

#### Scenario: README links the guide

- **WHEN** the README is inspected
- **THEN** it links `docs/deployment.md`

#### Scenario: Commands pass the required context

- **WHEN** the deployment guide's `infra` bootstrap, OIDC deploy and destroy commands are inspected
- **THEN** each one names an existing `infra/package.json` script and passes `paymentGateway`, `paymentApiUrl` and `budgetEmail`

#### Scenario: Scripts build before running CDK

- **WHEN** the `bootstrap`, `deploy:oidc` and `destroy` scripts of `infra/package.json` are inspected
- **THEN** each one bundles the functions and compiles the app before calling `cdk`
