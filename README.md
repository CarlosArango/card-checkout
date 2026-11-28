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

## Checks

The same commands run in CI on every pull request and push to `main`.

| Command             | What it checks                                                                  |
| ------------------- | ------------------------------------------------------------------------------- |
| `pnpm format:check` | Prettier formatting (`pnpm format` fixes it)                                    |
| `pnpm lint`         | ESLint with type-aware typescript-eslint rules                                  |
| `pnpm typecheck`    | `tsc --noEmit` in every package                                                 |
| `pnpm test`         | Jest in every package; fails below 80% lines, branches, functions or statements |
