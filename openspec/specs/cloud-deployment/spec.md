# cloud-deployment Specification

## Purpose

Defines how the app runs on AWS: the frontend and the API behind one HTTPS origin with security headers, a private database, secrets kept out of the code and the repository, migrations applied on deploy, keyless deploys from `main`, and a cost guard.

## Requirements

### Requirement: Frontend and API share one HTTPS origin

The deployed app SHALL serve the frontend and the API from the same CloudFront domain over HTTPS. Paths under `/api/` SHALL reach the API without caching; every other path SHALL serve the frontend, and an unknown path SHALL return the frontend's `index.html` so client-side routes work on refresh. Plain HTTP requests SHALL be redirected to HTTPS.

#### Scenario: API path

- **WHEN** the synthesized stack is inspected
- **THEN** the distribution has a `/api/*` behavior pointing at the HTTP API with the caching-disabled policy and all HTTP methods allowed

#### Scenario: Client route on refresh

- **WHEN** the viewer-request function of the frontend behavior receives `/products/abc`
- **THEN** it rewrites the request to `/index.html`, and it leaves `/assets/index.js` unchanged

#### Scenario: API 404 passes through

- **WHEN** the synthesized stack is inspected
- **THEN** the distribution has no error response that replaces 404s with `/index.html`, and the `/api/*` behavior has no viewer-request function

#### Scenario: HTTP redirects

- **WHEN** the synthesized stack is inspected
- **THEN** every behavior uses the redirect-to-HTTPS viewer protocol policy

### Requirement: Responses carry security headers

Every frontend response SHALL carry a Content Security Policy that only allows the app's own origin and the payment gateway sandbox for connections, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, a strict `Referrer-Policy` and `frame-ancestors 'none'`.

#### Scenario: Headers policy

- **WHEN** the synthesized stack is inspected
- **THEN** the default behavior has a response headers policy with those headers, and its CSP `connect-src` lists only `'self'` and the sandbox URL

### Requirement: The frontend bucket is private

The frontend bucket SHALL block all public access and SHALL be readable only by the distribution through Origin Access Control.

#### Scenario: Private bucket

- **WHEN** the synthesized stack is inspected
- **THEN** the bucket blocks public access and its policy grants read only to the CloudFront service principal for this distribution

### Requirement: The database is private

The PostgreSQL database SHALL live in private subnets, SHALL accept connections only from the API and migrate functions, and SHALL use generated credentials stored in Secrets Manager.

#### Scenario: No public database

- **WHEN** the synthesized stack is inspected
- **THEN** the database instance is not publicly accessible, its security group allows port 5432 only from the functions' security group, and its credentials come from a generated secret

### Requirement: Secrets stay out of the code and the stack

Gateway keys SHALL be read at runtime from SSM SecureString parameters, and the database password from Secrets Manager. No secret value SHALL appear in the repository, the synthesized template or the functions' environment variables.

#### Scenario: Environment holds names only

- **WHEN** the synthesized stack is inspected
- **THEN** the functions' environment variables hold parameter and secret names, not values, and the functions are allowed to read only those parameters and that secret

#### Scenario: Values loaded at startup

- **WHEN** the API function starts with the parameter and secret names in its environment
- **THEN** it reads their values, builds `DATABASE_URL`, and starts with the same configuration validation as locally

### Requirement: The API runs as one reused app per container

The API function SHALL create the NestJS app once per container and reuse it across invocations, with a database pool of one connection. The HTTP API SHALL throttle requests.

#### Scenario: Warm invocation

- **WHEN** the handler is invoked twice in the same container
- **THEN** the app is created once

#### Scenario: Throttling

- **WHEN** the synthesized stack is inspected
- **THEN** the HTTP API's default stage sets a rate and burst limit

### Requirement: Migrations run on deploy

A deploy SHALL apply pending migrations, including the product seed, after the database is available and before the deploy finishes, and SHALL run them again whenever the backend code changes. A failed migration SHALL fail the deploy.

#### Scenario: Trigger after the database

- **WHEN** the synthesized stack is inspected
- **THEN** a migrate function runs as a deploy trigger that depends on the database

#### Scenario: Migration failure

- **WHEN** the migrate function's migrations throw
- **THEN** the function invocation fails, so the deploy fails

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

### Requirement: Frontend and API deploy with the same gateway mode

The deploy workflow SHALL build the frontend with the same gateway mode it deploys the API with, both from the `PAYMENT_GATEWAY` repository variable (`fake` by default), and SHALL pass the sandbox URL and public key to the frontend build from repository secrets.

#### Scenario: Same source

- **WHEN** the deploy workflow file is inspected
- **THEN** the frontend build's `VITE_PAYMENT_GATEWAY` and the API's `PAYMENT_GATEWAY` come from the same expression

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

### Requirement: Private functions reach the internet through one NAT instance

The API and migrate functions SHALL reach the internet through a single NAT instance with 1 GB of memory. The instance SHALL accept traffic only from inside the VPC. It SHALL be created after its subnet's internet route and deleted before that route and the internet gateway attachment.

#### Scenario: Instance size

- **WHEN** the synthesized stack is inspected
- **THEN** it has exactly one NAT instance, of type `t4g.micro`, and no NAT gateway

#### Scenario: No traffic from the internet

- **WHEN** the synthesized stack is inspected
- **THEN** the only inbound rule of the NAT instance's security group is the VPC's own address range

#### Scenario: Creation and deletion order

- **WHEN** the synthesized stack is inspected
- **THEN** the NAT instance depends on its subnet's default route, and that route depends on the internet gateway attachment

### Requirement: Open pages survive a deploy

A frontend deploy SHALL keep the files of earlier builds that the new build doesn't have, so a page loaded before the deploy can still download its scripts, styles and fonts. Files that both builds have under the same name SHALL be replaced by the new build's.

#### Scenario: Earlier files are kept

- **WHEN** the stack is synthesized
- **THEN** its only frontend deployment is set not to delete bucket files that are missing from the new build
