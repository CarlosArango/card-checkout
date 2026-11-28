# Tasks

Start after PR #8 (`frontend-product-page`) is merged, and rebase `feat/infra-cdk` on `main`.

## 1. Package and versions

- [x] 1.1 Check on npm the current exact versions of `aws-cdk-lib`, `aws-cdk`, `constructs`, `esbuild`, `@codegenie/serverless-express`, `@aws-sdk/client-ssm` and `@aws-sdk/client-secrets-manager`, and check in the AWS Lambda runtimes docs whether `nodejs26.x` is GA (otherwise use `nodejs24.x` and note it in the architecture doc). Add them to the catalog. Create `infra/` (`@card-checkout/infra`) with `package.json`, `tsconfig`, `cdk.json`, `bin/app.ts`, a Jest config with the 80% threshold, and `synth`, `test` and `typecheck` scripts. Verify: `pnpm install --frozen-lockfile` after committing the lockfile, and `pnpm --filter @card-checkout/infra synth` on an empty stack.

## 2. Backend on Lambda

- [x] 2.1 Make `CORS_ORIGIN` optional in `loadConfig` and call `enableCors` only when it is set; update `.env.example`. Tests: the http-api scenarios "No origin configured" and "Invalid CORS origin", and the existing CORS tests still pass. Verify: backend tests pass.
- [x] 2.2 Write `loadAwsEnv(env, { ssm, secrets })`: it reads the RDS secret and the optional SSM parameters named in the environment, and returns the environment with `DATABASE_URL` (`sslmode=no-verify`) and the `PAYMENT_*` values set. Tests with stubbed clients: secret to URL, parameters present, parameters missing, and a secret read failure. Verify: the tests pass.
- [x] 2.3 Add `@codegenie/serverless-express` and write `src/lambda.ts` (creates the app once with pool size 1 and reuses it) and `src/migrate-lambda.ts` (runs the migrations and throws on failure). Tests: the "Warm invocation" and "Migration failure" scenarios. Then bundle both entries with esbuild as the stack will, and boot the API bundle locally against the dev database with a fake Lambda event. Verify: the tests pass, and the bundle answers `GET /api/v1/products`.

## 3. Stack

- [x] 3.1 Add the network and the database: VPC, NAT instance, the functions' security group, and RDS with a generated secret. Tests: the "No public database" scenario. Verify: the tests pass and synth succeeds.
- [x] 3.2 Add the API function, the HTTP API with throttling, the migrate trigger after the database, and IAM limited to the named secret and parameters. Tests: the "Environment holds names only", "Throttling" and "Trigger after the database" scenarios. Verify: the tests pass.
- [x] 3.3 Add the frontend bucket, the distribution with the `/api/*` behavior, the SPA fallback function, the headers policy (sandbox URL from context), the bucket deployment of `apps/frontend/dist`, and outputs for the site URL. Tests: the "API path", "Client route on refresh", "API 404 passes through", "HTTP redirects", "Headers policy" and "Private bucket" scenarios, plus a unit test of the fallback function's rewrite. Verify: the tests pass.
- [x] 3.4 Add the budget, with the email from context. Test: the "Budget" scenario. Verify: the tests pass.

## 4. Deploy pipeline

- [x] 4.1 Add `GithubOidcStack` and the `deploy:oidc` script. Test: the "Role trust" scenario, and that the role can only assume the CDK bootstrap roles. Verify: the tests pass.
- [ ] 4.2 Add synth and the infra tests to `ci.yml`, and add `deploy.yml` (after CI succeeds on `main`, plus `workflow_dispatch`; OIDC credentials from `AWS_DEPLOY_ROLE_ARN`; frontend build with `VITE_API_URL=/api/v1`; `cdk deploy`; one deploy at a time). Verify: CI passes on the PR, and `deploy.yml` is valid (`actionlint`, or a dry read of the workflow syntax).

## 5. Docs and checks

- [ ] 5.1 Update `docs/architecture.md` §6 (the same-origin diagram, the trigger migrations, OIDC, optional CORS) and add a README "Deploy to AWS" section: one-time setup (bootstrap, OIDC stack, repository variables, SSM parameters), deploying, the URLs, and `cdk destroy`. Verify: the docs match the code.
- [ ] 5.2 Run format check, lint, typecheck, tests with coverage over 80% in every package, synth, and the frontend build. Verify: all pass.

## Workflow follow-up

- Push `feat/infra-cdk`, open the PR, and archive the change in the PR after CI passes; merge only when asked.
- The first real deploy happens only with the user's explicit yes, after they run the one-time setup.
