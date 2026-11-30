# Deploy to AWS

The infrastructure lives in `infra/` (AWS CDK, `us-east-1`). See [the architecture](architecture.md#6-infrastructure-aws-us-east-1) for what it creates. Deploys run from GitHub Actions with OIDC, so no AWS keys are stored anywhere.

## One-time setup

You need the dependencies installed, a root `.env` (copied from `.env.example`), and AWS credentials for the account in your shell: an administrator identity, not the root user. Every CDK command synthesizes both stacks, so it needs the frontend build first and the three `-c` values. In `fake` mode nothing calls the sandbox, so `https://sandbox.example.com/v1` works as the base URL.

```bash
pnpm --filter @card-checkout/frontend build
```

```bash
pnpm --filter @card-checkout/infra run bootstrap aws://<account-id>/us-east-1 -c paymentGateway=fake -c paymentApiUrl=<sandbox base URL> -c budgetEmail=<email>
```

```bash
pnpm --filter @card-checkout/infra run deploy:oidc -c paymentGateway=fake -c paymentApiUrl=<sandbox base URL> -c budgetEmail=<email>
```

The last command prints `DeployRoleArn`. In the repository's **Settings → Secrets and variables → Actions**, set these, with `AWS_DEPLOY_ROLE_ARN` last: from then on, every push to `main` that passes CI deploys. The repository is public, so the sandbox URL and the email are secrets: they stay out of the workflow logs.

| Name                  | Kind     | Value                                                            |
| --------------------- | -------- | ---------------------------------------------------------------- |
| `PAYMENT_GATEWAY`     | Variable | `fake` (default) or `sandbox` once the parameters below exist    |
| `PAYMENT_API_URL`     | Secret   | The gateway sandbox base URL, or the placeholder in `fake` mode  |
| `PAYMENT_PUBLIC_KEY`  | Secret   | The sandbox public key, for the frontend build (`sandbox` only)  |
| `BUDGET_EMAIL`        | Secret   | Where the monthly budget alert goes                              |
| `AWS_DEPLOY_ROLE_ARN` | Variable | The `DeployRoleArn` output; the Deploy workflow skips without it |

To use the real sandbox, store the sandbox keys as SSM parameters (SecureString) and set `PAYMENT_GATEWAY=sandbox`:

```bash
aws ssm put-parameter --type SecureString --name /card-checkout/payment/public-key --value <pub_test_...>
```

```bash
aws ssm put-parameter --type SecureString --name /card-checkout/payment/private-key --value <prv_test_...>
```

```bash
aws ssm put-parameter --type SecureString --name /card-checkout/payment/integrity-secret --value <test_integrity_...>
```

```bash
aws ssm put-parameter --type SecureString --name /card-checkout/payment/events-secret --value <test_events_...>
```

Then register `<SiteUrl>/api/v1/payment-events` as the events URL in the gateway's **sandbox** dashboard.

If the repository is recreated or renamed, its subject changes: copy the new `sub_claim_prefix`, without `repo:`, into `REPOSITORY_SUBJECT` (`infra/lib/github-oidc-stack.ts`) and run `deploy:oidc` again. To read it:

```bash
gh api repos/CarlosArango/card-checkout/actions/oidc/customization/sub
```

## Deploying

Every push to `main` that passes CI deploys (the **Deploy** workflow can also be run by hand). It builds the frontend with `VITE_API_URL=/api/v1`, bundles the API, runs the migrations and publishes the site. The stack outputs `SiteUrl` (the store) and `ApiDocsUrl` (Swagger).

To check the templates locally without credentials:

```bash
pnpm --filter @card-checkout/frontend build && pnpm --filter @card-checkout/infra synth -c paymentGateway=fake -c paymentApiUrl=https://sandbox.example.com/v1 -c budgetEmail=you@example.com
```

## Tearing down

```bash
pnpm --filter @card-checkout/infra run destroy -c paymentGateway=fake -c paymentApiUrl=<sandbox base URL> -c budgetEmail=<email>
```

This deletes the database, the bucket and everything else in `CardCheckoutStack`. The OIDC stack and the SSM parameters stay until you remove them.
