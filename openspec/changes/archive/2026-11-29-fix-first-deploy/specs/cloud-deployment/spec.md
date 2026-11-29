# Spec Delta

## MODIFIED Requirements

### Requirement: Deploys from main need no stored keys

Commits to `main` SHALL be deployed by GitHub Actions only after CI passes, assuming an AWS role through OIDC. The role SHALL trust only this repository's `main` branch, identified by GitHub's immutable subject. No AWS access key SHALL be stored in GitHub.

#### Scenario: Role trust

- **WHEN** the synthesized OIDC stack is inspected
- **THEN** the role trusts the GitHub OIDC provider only for `repo:CarlosArango@4949126/card-checkout@1475518702:ref:refs/heads/main` with audience `sts.amazonaws.com`

#### Scenario: Deploy after CI

- **WHEN** CI succeeds for a push to `main`
- **THEN** the deploy workflow builds the app with `VITE_API_URL=/api/v1` and runs `cdk deploy` with the assumed role

### Requirement: Spending is guarded

The stack SHALL create a monthly AWS budget of USD 30 that emails an alert when actual spend passes 80%.

#### Scenario: Budget

- **WHEN** the synthesized stack is inspected
- **THEN** a USD 30 monthly cost budget exists with an 80% actual-spend email notification

## ADDED Requirements

### Requirement: One-time setup commands run as documented

The README SHALL document every command of the one-time setup with the context values it needs, starting from a checkout with its dependencies installed and a root `.env`.

#### Scenario: Commands pass the required context

- **WHEN** the README's `infra` bootstrap, OIDC deploy and destroy commands are inspected
- **THEN** each one names an existing `infra/package.json` script and passes `paymentGateway`, `paymentApiUrl` and `budgetEmail`

#### Scenario: Scripts build before running CDK

- **WHEN** the `bootstrap`, `deploy:oidc` and `destroy` scripts of `infra/package.json` are inspected
- **THEN** each one bundles the functions and compiles the app before calling `cdk`
