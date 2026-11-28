# Proposal

## Why

The challenge requires the app to run in the cloud (AWS), with HTTPS and security headers as a bonus. Today the API and frontend only run locally. This change adds one CDK stack that deploys both, and a GitHub Actions workflow that deploys `main` with OIDC, so no AWS keys are stored anywhere.

## What Changes

- **New `infra` workspace package** with one CDK stack, following `docs/architecture.md` §6:
  - **Frontend:** a private S3 bucket behind CloudFront with Origin Access Control, a response headers policy (CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'`) and SPA fallback to `index.html`.
  - **API:** API Gateway HTTP API with throttling, in front of a Lambda running the NestJS app inside a VPC.
  - **Same origin:** CloudFront routes `/api/*` to the HTTP API with caching disabled, so the browser talks to one origin. The frontend is built with `VITE_API_URL=/api/v1`, and the API needs no CORS in production.
  - **Database:** a private RDS PostgreSQL `db.t4g.micro` with generated credentials in Secrets Manager.
  - **Egress:** a `t4g.nano` NAT instance, so the Lambda can reach the payment gateway sandbox.
  - **Secrets:** gateway keys are read from SSM SecureString parameters, created by hand; the stack only references their names.
  - **Cost guard:** an AWS Budgets alert at USD 10.
- **Migrations on every deploy:** a migrate Lambda in the VPC runs as a CDK trigger after the database is ready and whenever the backend code changes.
- **Backend:**
  - a Lambda handler that boots the Nest app once per container and reuses it, with a one-connection pool;
  - a startup step that reads the database secret and SSM parameters into the environment before `loadConfig`;
  - `CORS_ORIGIN` becomes optional: unset means no CORS headers (same-origin deploys), set means only that origin, as today.
- **Deploy pipeline:**
  - a one-time `GithubOidc` stack, deployed by hand, with the IAM role that GitHub Actions assumes, trusted only for this repository's `main` branch;
  - a `deploy` workflow that runs after CI passes on `main`: builds, then `cdk deploy`;
  - CI runs `cdk synth` and the infra tests on every pull request.
- **Docs:** the architecture doc and README describe the deploy, the one-time setup, the SSM parameters to create, the live URLs and `cdk destroy`.

**Out of scope:** a custom domain and certificate (the CloudFront domain already serves HTTPS), WAF, RDS Proxy, multiple environments, the real gateway adapter (a separate change; AWS runs the fake gateway until it lands), alarms beyond the budget.

## Capabilities

### New Capabilities

- `cloud-deployment`: how the app runs on AWS: one origin over HTTPS with security headers, a private database, secrets kept out of the code, migrations on deploy, keyless deploys from `main`, and a cost guard.

### Modified Capabilities

- `http-api`: `CORS_ORIGIN` becomes optional; without it the API sends no CORS headers.
- `quality-gates`: CI also synthesizes the CDK stack and runs the infra tests.

## Impact

- **New package:** `infra/` (already listed in `pnpm-workspace.yaml`), with Jest tests using CDK assertions and the same 80% coverage threshold.
- **New dependencies (exact versions in the catalog, checked on npm when implementing):** `aws-cdk-lib` 2.278.0, `aws-cdk` 2.1149.0, `constructs`, `esbuild` (bundling), `@codegenie/serverless-express` 5.0.0 in the backend, and the AWS SDK v3 SSM and Secrets Manager clients (the Lambda runtime provides them; they are only bundled for types and tests).
- **Backend code:** `src/lambda.ts`, `src/migrate-lambda.ts`, an AWS environment loader, and the CORS change in `config.ts` and `create-app.ts`.
- **CI:** `.github/workflows/ci.yml` gains synth; new `.github/workflows/deploy.yml`.
- **AWS (only when the user deploys):** about USD 20–25 a month while it runs; `cdk destroy` after evaluation.
- **Depends on:** PR #8 (`frontend-product-page`), which makes the frontend build read `VITE_API_URL`. Implementation starts after it merges.
