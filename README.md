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

The API listens on `PORT` (3000 by default) under `/api/v1`, with interactive docs at [`/api/docs`](http://localhost:3000/api/docs) and the OpenAPI JSON at `/api/docs-json`. It reads `.env` from the repository root and refuses to start if `DATABASE_URL`, `BASE_FEE_IN_CENTS`, `DELIVERY_FEE_IN_CENTS` or `CORS_ORIGIN` is missing or invalid.

`PAYMENT_GATEWAY` picks the payment gateway: `fake` (the default) or `sandbox`.

**`fake`** needs no keys and mirrors the sandbox test cards. It reads the card's last four digits from a card token shaped `tok_fake_<last4>_<anything>`:

| Last four | Final status |
| --------- | ------------ |
| `4242`    | `APPROVED`   |
| `1111`    | `DECLINED`   |
| any other | `ERROR`      |

A purchase answers `PENDING` first, and its first `GET /api/v1/transactions/:id` returns the final status. A token in any other format ends the purchase as `ERROR`.

**`sandbox`** charges the payment gateway's sandbox. Put the sandbox's `PAYMENT_API_URL`, `PAYMENT_PUBLIC_KEY`, `PAYMENT_PRIVATE_KEY` and `PAYMENT_INTEGRITY_SECRET` in the root `.env`. The API refuses to start with production keys (only `pub_test_`, `prv_test_` and `test_integrity_` keys) or a URL that isn't a `sandbox.*` host. To check the keys end to end, charging the sandbox's approved and declined test cards:

```bash
pnpm --filter @card-checkout/backend test:sandbox
```

## Run the frontend

```bash
pnpm --filter @card-checkout/frontend dev       # http://localhost:5173
pnpm --filter @card-checkout/frontend build     # writes apps/frontend/dist
```

The frontend reads `VITE_API_URL` from the repository root `.env` (copy it from `.env.example`: `http://localhost:3000/api/v1`) and the build fails without it. Start the API first: the store at `/` lists its products, and each one opens at `/products/:id`.

## Checks

The same commands run in CI on every pull request and push to `main`.

| Command                                       | What it checks                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------------------- |
| `pnpm format:check`                           | Prettier formatting (`pnpm format` fixes it)                                    |
| `pnpm lint`                                   | ESLint with type-aware typescript-eslint rules                                  |
| `pnpm typecheck`                              | `tsc --noEmit` in every package                                                 |
| `pnpm test`                                   | Jest in every package; fails below 80% lines, branches, functions or statements |
| `pnpm --filter @card-checkout/frontend build` | The frontend production build                                                   |
