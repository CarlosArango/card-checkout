# Proposal

## Why

The first deploy cannot work today. The role trusts an OIDC subject GitHub does not send for this repository, so GitHub Actions could never assume it. The README's bootstrap command stops before reaching AWS. The budget alert, at USD 10, is also below the stack's estimated cost, so it would fire every month the stack stays up.

## What Changes

- The deploy role trusts this repository's immutable subject, with the owner and repository ids, for `main` only.
- A `bootstrap` script in `infra/` builds what synthesis needs, and the README documents it with the context values it requires.
- The README sets `AWS_DEPLOY_ROLE_ARN` last, because setting it turns on deploys, and explains the placeholder sandbox URL for fake mode.
- The monthly budget rises from USD 10 to USD 30, still alerting at 80%.

Out of scope: running bootstrap or any deploy, GitHub settings and secrets, root MFA and the admin identity, testing the real sandbox, the Lambda concurrency limit.

Delivered as one branch (`fix/first-deploy`) and one PR.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cloud-deployment`: the subject the deploy role trusts, the documented one-time setup, and the budget amount.

## Impact

- `infra/bin/app.ts`, `infra/lib/github-oidc-stack.ts`, `infra/lib/card-checkout-stack.ts`, `infra/package.json` and their tests.
- `README.md` and `docs/architecture.md`.
- No application code, dependency or workflow changes. Neither stack is deployed, so nothing is replaced.
