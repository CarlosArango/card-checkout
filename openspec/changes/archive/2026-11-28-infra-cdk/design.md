# Design

## Context

- **Architecture:** `docs/architecture.md` §6 already fixes the shape: one CDK stack in `us-east-1` with S3 and CloudFront (OAC and a headers policy), an API Gateway HTTP API with throttling, a NestJS Lambda in a VPC, private RDS `db.t4g.micro`, a `t4g.nano` NAT instance, SSM for keys, and a USD 10 budget. The versions are in §2: `aws-cdk-lib` 2.278.0, `aws-cdk` 2.1149.0, `@codegenie/serverless-express` 5.0.0, Lambda `nodejs26.x`.
- **Backend today:**
  - `main.ts` calls `loadConfig(process.env)` and listens on a port;
  - `migrate.ts` runs TypeORM migrations, including the product seed;
  - `loadConfig` requires `DATABASE_URL`, the two fees and `CORS_ORIGIN`;
  - the package compiles to CommonJS with `tsc`, and NestJS 12 is ESM-only, loaded through Node's `require(esm)`.
- **Frontend today:** after PR #8, `vite build` needs `VITE_API_URL` and bakes it in as `__API_URL__`.
- **Decided with the user:**
  - deploy from GitHub Actions with OIDC;
  - migrations run on every deploy;
  - AWS runs the fake gateway until the real adapter change lands.

## Goals / Non-Goals

**Goals:**

- `cdk deploy` creates a working app at the CloudFront URL: the store, a product, the checkout, and Swagger at `/api/docs`.
- `cdk synth` and the stack tests run in CI without AWS credentials.
- A push to `main` deploys with no stored keys.

**Non-Goals:**

- Zero-downtime database changes, blue/green, multiple stages.
- Observability beyond Lambda's default CloudWatch logs.

## Decisions

### One origin through CloudFront

- **How:** the distribution has two origins:
  - the S3 bucket as the default behavior;
  - the HTTP API for `/api/*`, with `CachePolicy.CACHING_DISABLED`, `OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER` and all methods allowed.
- **What it buys:**
  - the frontend is built with `VITE_API_URL=/api/v1`, a value known before deploying;
  - the API needs no CORS, because the browser only sees one origin;
  - there is no dependency cycle: the API doesn't need the distribution's domain, and the build doesn't need the API's URL.
- **Alternative rejected:** the browser calling the API Gateway URL directly, as the architecture diagram shows. It needs a two-step deploy (deploy, read the API URL, build, upload) and a `CORS_ORIGIN` that points at the distribution, which creates a CloudFormation cycle. The architecture diagram is updated in this change.
- **`/api/docs`** is served through the same behavior, so Swagger stays public.

### `CORS_ORIGIN` becomes optional

- `loadConfig` returns `corsOrigin: string | undefined`, and `configureApp` calls `enableCors` only when it is set.
- Local development still sets it to `http://localhost:5173`, so nothing changes there.
- `.env.example` keeps the variable with a comment saying that same-origin deploys leave it unset.

### SPA fallback

- **How:** a CloudFront Function on viewer request on the default (S3) behavior rewrites any path without a file extension to `/index.html`, so `/products/:id` survives a refresh. The function is about 6 lines.
- **Alternative rejected:** distribution-wide error responses (403/404 → `/index.html`). They also apply to `/api/*` and would turn real API 404s, such as an unknown product, into the app's HTML.

### Security headers

- `ResponseHeadersPolicy` on the default behavior:
  - HSTS at 2 years with subdomains;
  - `nosniff`;
  - `Referrer-Policy: strict-origin-when-cross-origin`;
  - `X-Frame-Options: DENY`;
  - CSP: `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self' <sandbox URL>; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`.
- The sandbox URL comes from a CDK context value (`paymentApiUrl`), so the frontend can tokenize cards. It is a public URL, not a secret.
- The API keeps Helmet's headers; CloudFront doesn't override them on `/api/*`.

### Lambda packaging

Proven locally in task 2.3: both bundles boot, and the API answers products, a 404 and the docs through an HTTP API v2 event.

- **Runtime:** `nodejs24.x`, ARM64, 512 MB and a 15 s timeout. Node.js 26 is still a public preview on Lambda, and the architecture names 24 as the fallback.
- **Bundle from `tsc` output, not from sources:** esbuild can't emit decorator metadata, and Nest's dependency injection needs it. So the backend is built first (`pnpm --filter @card-checkout/backend build`), and the bundling entries are `apps/backend/dist/lambda.js` and `dist/migrate-lambda.js`.
- **esbuild options:** `NodejsFunction` with the local esbuild (no Docker), CommonJS output. Nest 12 is ESM-only, and one of its packages calls `createRequire(import.meta.url)`, so `import.meta.url` is defined from `__filename` through a banner.
- **Externals:**
  - `@aws-sdk/*`, provided by the runtime;
  - Nest's optional peers that the app never loads: `@nestjs/microservices`, `@nestjs/websockets/*`, `@fastify/static`;
  - `swagger-ui-dist`, which Swagger needs as files on disk. An after-bundling hook copies it next to the bundle.

### App reuse and configuration on AWS

- **`lambda.ts`:**
  1. on the first invocation, `loadAwsEnv()` reads the SSM parameters and the RDS secret named in the environment, then fills `DATABASE_URL` (with `sslmode=no-verify`: encrypted, but the RDS CA isn't in Node's trust store) and the `PAYMENT_*` variables;
  2. then it calls `loadConfig` and `createApp`, and wraps Express with `@codegenie/serverless-express`;
  3. later invocations reuse the same promise.
- **Pool size:** a new optional `DATABASE_POOL_SIZE` (default 5). Lambda sets 1.
- **`loadAwsEnv`** is a small function that takes the SDK clients as parameters, so it is unit-tested without AWS.
- **SSM parameters**, created by hand once and documented in the README, read with one `GetParametersByPath` on `PAYMENT_PARAMETERS_PATH=/card-checkout/payment`:
  - `/card-checkout/payment/public-key`;
  - `/card-checkout/payment/private-key`;
  - `/card-checkout/payment/integrity-secret`.
- **Database secret:** its ARN arrives in `DATABASE_SECRET_ARN`.
- **Until the real adapter lands:** the stack sets `PAYMENT_GATEWAY=fake`, and the parameters are optional. This change reads them only if they exist, so the gateway change can use them later without touching the infra.
- **Fees:** `BASE_FEE_IN_CENTS` and `DELIVERY_FEE_IN_CENTS` are plain environment values, since they are not secrets.

### Migrations as a CDK trigger

- **How:** `triggers.TriggerFunction` (from `aws-cdk-lib/triggers`) runs `migrate-lambda.ts` with `executeAfter: [database]`.
  - It runs again whenever its code hash changes, and migrations ship inside the bundle, so a new migration triggers a run.
  - A thrown error fails the deploy.
- **Alternative rejected:** a hand-written custom resource with a provider framework. The trigger construct is the built-in version of the same thing.

### Network

- **VPC:** 2 AZs with public and private-with-egress subnets, and `NatProvider.instanceV2` with `t4g.nano` and one NAT.
- **Placement:** the API and migrate functions share a security group in the private subnets. The RDS security group allows 5432 only from it.
- **RDS:** PostgreSQL 18, `db.t4g.micro`, 20 GB gp3, no Multi-AZ, 1-day backups, `deletionProtection: false` and `removalPolicy: DESTROY`, so `cdk destroy` leaves nothing billing. Credentials come from `Credentials.fromGeneratedSecret('app')`.

### GitHub OIDC

- **`GithubOidcStack`:** a second, tiny stack in the same app, deployed once by hand (`pnpm --filter @card-checkout/infra deploy:oidc`).
  - It creates the `token.actions.githubusercontent.com` OIDC provider and a role.
  - The trust condition is `sub = repo:CarlosArango/card-checkout:ref:refs/heads/main` and `aud = sts.amazonaws.com`.
  - The role may only assume the CDK bootstrap roles (`cdk-hnb659fds-*`), which do the real work. This is the least privilege CDK supports.
- **`deploy.yml`:**
  - runs on `workflow_run` of CI for `main`, only when CI concluded with success;
  - also has `workflow_dispatch`;
  - steps: `permissions: id-token: write`, `aws-actions/configure-aws-credentials` with the role ARN from a repository variable (`AWS_DEPLOY_ROLE_ARN`, not a secret), install, frontend build with `VITE_API_URL=/api/v1`, `cdk deploy CardCheckoutStack --require-approval never`;
  - `concurrency` keeps deploys one at a time.
- **One-time setup, documented:** `cdk bootstrap` and `deploy:oidc` with the user's IAM Identity Center profile, then the repository variable.

### Budget

`CfnBudget` sets USD 10 a month, with an 80% actual-spend email notification. The address comes from CDK context (`budgetEmail`) and is passed at deploy time from a repository variable, so it is not committed.

### Tests

- **Infra:** Jest with `aws-cdk-lib/assertions` (`Template.fromStack`), one test per scenario in the `cloud-deployment` spec. Tests don't bundle real code: entries are bundled once in a Jest global setup, or bundling is stubbed with `Code.fromInline` through a stack prop.
- **Backend:** tests for `loadAwsEnv`, the handler's reuse, the migrate handler's failure, and the optional CORS.

## Risks / Trade-offs

- **[Risk] `nodejs26.x` may not be GA in Lambda yet.** → Check the AWS runtimes page in task 1.1. If it isn't, use `nodejs24.x`, which the architecture already names as the fallback.
- **[Risk] Bundling NestJS 12 (ESM-only) with esbuild.** → Task 2.1 proves a local boot of the bundle before any AWS work, with the ESM-output fallback.
- **[Risk] The first deploy needs manual steps:** bootstrap, the OIDC stack, a repository variable, and optionally the SSM parameters. → All documented in the README with exact commands. The app works without the SSM parameters because AWS runs the fake gateway.
- **[Trade-off] Cold starts:** a VPC Lambda with Nest takes 1–2 s on first hit. → Acceptable for a demo. No provisioned concurrency (cost).
- **[Trade-off] A single NAT instance has no high availability.** → Fine for an evaluation deploy, and it costs about USD 30 a month less than a NAT Gateway.
- **[Risk] Leaving it running costs money.** → The budget alert, plus `cdk destroy` documented as the last step.

## Migration Plan

1. Merge with CI green. This needs no AWS access, because CI only synthesizes.
2. The user runs the one-time setup locally: `cdk bootstrap`, `deploy:oidc`, the repository variables, and the SSM parameters when the keys exist.
3. Trigger the deploy workflow (or push to `main`) and open the CloudFront URL from the stack outputs.
4. **Rollback:** redeploy the previous commit through `workflow_dispatch`. **Teardown:** `cdk destroy CardCheckoutStack`.

Nothing is deployed and no AWS resource is created without the user's explicit yes.
