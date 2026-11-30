# card-checkout

Mobile-first single-page app and API to buy a product paying by card through a payment gateway sandbox.

> Work in progress. Architecture and decisions: [docs/architecture.md](docs/architecture.md).
> Specs and changes are managed with [OpenSpec](https://github.com/Fission-AI/OpenSpec) under [`openspec/`](openspec/).

## Local setup

**Prerequisites:** Node 26 (see `.nvmrc`), pnpm (any version; it switches to the one pinned in `package.json`), Docker.

```bash
nvm use
pnpm install
cp .env.example .env
docker compose up -d
```

`docker compose up -d` starts PostgreSQL on `localhost:5432` with the `DATABASE_URL` from `.env.example`. Stop it with `docker compose down` (data is kept in a named volume).

Backend tests need that PostgreSQL running. They use a separate `card_checkout_test` database (`TEST_DATABASE_URL`), created and migrated from scratch on every run, so development data is never touched. The name must end in `_test`, or the tests refuse to start.

## Run the API

```bash
pnpm --filter @card-checkout/backend build
pnpm --filter @card-checkout/backend migrate   # applies migrations and the product seed to DATABASE_URL
pnpm --filter @card-checkout/backend start     # or `dev` to rebuild and restart on change
```

The API listens on `PORT` (3000 by default) under `/api/v1`, with interactive docs at [`/api/docs`](http://localhost:3000/api/docs) and the OpenAPI JSON at `/api/docs-json`. It reads `.env` from the repository root and refuses to start if `DATABASE_URL`, `BASE_FEE_IN_CENTS` or `DELIVERY_FEE_IN_CENTS` is missing or invalid. `CORS_ORIGIN` is optional: set it to the frontend origin when the frontend runs on another origin (locally, `http://localhost:5173`); unset, the API sends no CORS headers.

`PAYMENT_GATEWAY` picks the payment gateway: `fake` (the default) or `sandbox`.

**`fake`** needs no keys and mirrors the sandbox test cards. It reads the card's last four digits from a card token shaped `tok_fake_<last4>_<anything>`:

| Last four | Final status |
| --------- | ------------ |
| `4242`    | `APPROVED`   |
| `1111`    | `DECLINED`   |
| any other | `ERROR`      |

A purchase answers `PENDING` first, and its first `GET /api/v1/transactions/:id` returns the final status. A token in any other format ends the purchase as `ERROR`.

**`sandbox`** charges the payment gateway's sandbox. Put the sandbox's `PAYMENT_API_URL`, `PAYMENT_PUBLIC_KEY`, `PAYMENT_PRIVATE_KEY`, `PAYMENT_INTEGRITY_SECRET` and `PAYMENT_EVENTS_SECRET` in the root `.env`. The API refuses to start with production keys (only `pub_test_`, `prv_test_`, `test_integrity_` and `test_events_` ones) or a URL that isn't a `sandbox.*` host. To check the keys end to end, charging the sandbox's approved and declined test cards:

```bash
pnpm --filter @card-checkout/backend test:sandbox
```

In `sandbox` mode the gateway also reports each payment's result to `POST /api/v1/payment-events`, so a payment is recorded even if the customer closes the browser. The API checks that the event is genuine and reads the transaction back before recording anything. Current limits:

- The gateway can't reach `localhost`, so events only arrive at a deployed site.
- A charge whose result is unclear (a timeout, for example) stays `PENDING` until its event arrives. If none ever does, it keeps its unit of stock until someone fixes it by hand.
- Events have not been tried against the live sandbox: check the first one by hand.

## Run the frontend

```bash
pnpm --filter @card-checkout/frontend dev       # http://localhost:5173
pnpm --filter @card-checkout/frontend build     # writes apps/frontend/dist
```

`VITE_PAYMENT_GATEWAY` picks how the browser turns the card into a token: `fake` (the default) needs no keys and no network, and `sandbox` encrypts the card and sends it to the payment gateway's sandbox. The key it encrypts with comes from `GET /api/v1/tokenization-key`, because the gateway doesn't let a browser read it. Set it to the same value as `PAYMENT_GATEWAY`: otherwise every purchase ends as `ERROR`. With `sandbox`, the build fails unless `VITE_PAYMENT_API_URL` is an `https` URL on a `sandbox.*` host and `VITE_PAYMENT_PUBLIC_KEY` starts with `pub_test_`.

The frontend reads `VITE_API_URL` from the repository root `.env` (copy it from `.env.example`: `http://localhost:3000/api/v1`) and the build fails without it. Start the API first: the store at `/` lists its products, and each one opens at `/products/:id`.

### Buying a product

1. **Product** (`/products/:id`): Pay with credit card opens the checkout over the page.
2. **Card and delivery** (`/products/:id/checkout`): the browser turns the card into a token. The number and CVC never reach this API, Redux or storage.
3. **Summary** (`/products/:id/checkout/summary`): the amounts, as the API calculates them, and the two documents to accept. Their links and tokens come from `GET /api/v1/acceptance`, because the gateway doesn't let a browser ask for them.
4. **Status** (`/transactions/:id`): follows the payment until it is final.
5. **Back to the product**, with its updated stock, by itself 10 seconds after the result.

Each payment's `Idempotency-Key` is saved before sending it, and used again until the API answers, even after a refresh. So paying again after a lost connection never charges twice.

In `fake` mode, try these cards with any future expiry and any CVC:

| Card                  | Result                             |
| --------------------- | ---------------------------------- |
| `4242 4242 4242 4242` | Approved                           |
| `4111 1111 1111 1111` | Declined, and the stock comes back |
| `5555 5555 5555 4444` | Error, and the stock comes back    |

"Fill with test data" in the form fills the approved card and a delivery address in one click. It shows in both modes, because neither charges real money.

## Checks

The same commands run in CI on every pull request and push to `main`.

| Command                                       | What it checks                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------------------- |
| `pnpm format:check`                           | Prettier formatting (`pnpm format` fixes it)                                    |
| `pnpm lint`                                   | ESLint with type-aware typescript-eslint rules                                  |
| `pnpm typecheck`                              | `tsc --noEmit` in every package                                                 |
| `pnpm test`                                   | Jest in every package; fails below 80% lines, branches, functions or statements |
| `pnpm --filter @card-checkout/frontend build` | The frontend production build                                                   |
| `pnpm --filter @card-checkout/infra synth`    | The CDK templates and the Lambda bundles, with placeholder context              |

## Deploy to AWS

The infrastructure lives in `infra/` (AWS CDK, `us-east-1`). See [the architecture](docs/architecture.md#6-infrastructure-aws-us-east-1) for what it creates. Deploys run from GitHub Actions with OIDC, so no AWS keys are stored anywhere.

### One-time setup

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

### Deploying

Every push to `main` that passes CI deploys (the **Deploy** workflow can also be run by hand). It builds the frontend with `VITE_API_URL=/api/v1`, bundles the API, runs the migrations and publishes the site. The stack outputs `SiteUrl` (the store) and `ApiDocsUrl` (Swagger).

To check the templates locally without credentials:

```bash
pnpm --filter @card-checkout/frontend build && pnpm --filter @card-checkout/infra synth -c paymentGateway=fake -c paymentApiUrl=https://sandbox.example.com/v1 -c budgetEmail=you@example.com
```

### Tearing down

```bash
pnpm --filter @card-checkout/infra run destroy -c paymentGateway=fake -c paymentApiUrl=<sandbox base URL> -c budgetEmail=<email>
```

This deletes the database, the bucket and everything else in `CardCheckoutStack`. The OIDC stack and the SSM parameters stay until you remove them.
