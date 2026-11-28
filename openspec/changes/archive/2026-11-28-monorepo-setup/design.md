# Design

## Context

The repo holds only docs and OpenSpec files. Stack and layout are fixed in `docs/architecture.md` (sections 2 and 3). Versions checked on npm on 2026-11-28 are consistent: `ts-jest` 29.4.15 accepts Jest 30 and TypeScript `<7`; `typescript-eslint` 8.74.0 accepts ESLint 10 and TypeScript `<6.1`; ESLint 10, Jest 30 and pnpm 12 all run on Node 26. The local machine currently has Node 22 and pnpm 9, so the toolchain must come from the repo, not from what is installed.

Later changes add `apps/backend` (NestJS, CommonJS), `apps/frontend` (Vite, ESM) and `infra` (CDK). Shared configs must work for both module systems.

## Goals / Non-Goals

**Goals:**

- One root config each for TypeScript strictness, ESLint, Prettier and Jest that later packages extend with a few lines.
- CI that mirrors the root scripts exactly, so "green locally" means "green in CI".

**Non-Goals:**

- Build or bundling setup for any app (each app's change owns it).
- Coverage reporting to external services or PR comments; the README change reports coverage.
- Pre-commit hooks (CI is the gate; hooks add a dependency for no extra guarantee).

## Decisions

**Workspace and versions.** `pnpm-workspace.yaml` lists `apps/*`, `packages/*`, `infra`, and a `catalog:` with exact versions. Packages declare `"typescript": "catalog:"`. Root `package.json` sets `"packageManager": "pnpm@12.23.0"` and `"engines": { "node": ">=26" }`; `.nvmrc` holds `26`. Node 25+ no longer ships Corepack, so pnpm itself enforces the version: any installed pnpm switches to the one in `packageManager` (verified with pnpm 12.23.0 switching to 12.22.0). _Alternative:_ per-package version ranges, rejected because versions drift and the requirements ask for pinned versions.

**Shared configs as `.mjs`.** `eslint.config.mjs` and `jest.config.base.mjs` at the root, and each package's `jest.config.mjs` imports the base. The `.mjs` extension makes them ESM whatever the package's `type`, so the CommonJS backend and the ESM frontend share them unchanged. _Alternative:_ TypeScript config files, rejected because Jest needs `ts-node` to read them.

**TypeScript base holds strictness only.** `tsconfig.base.json` sets `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `isolatedModules`, `skipLibCheck` and `forceConsistentCasingInFileNames`. `module`, `target`, `lib` and `jsx` are left to each package, because NestJS and Vite need different values.

**Lint once from the root, typecheck per package.** `pnpm lint` runs `eslint .` with the flat config: `@eslint/js` recommended plus `typescript-eslint` `recommendedTypeChecked` using `projectService`, so each file is checked against its own package's tsconfig. `pnpm typecheck` runs `pnpm -r --if-present typecheck` (`tsc --noEmit` in each package). No `eslint-config-prettier`: ESLint 10 core and typescript-eslint's recommended sets have no formatting rules left to disable.

**Prettier owns formatting.** `.prettierrc` uses defaults plus `singleQuote: true` and `printWidth: 100`. `.prettierignore` excludes `pnpm-lock.yaml`, `coverage`, `dist`, `cdk.out` and `.agents` (OpenSpec regenerates those files). `pnpm format:check` runs `prettier --check .`.

**Coverage threshold per package.** `jest.config.base.mjs` exports `collectCoverage: true`, `coverageReporters: ['text-summary', 'lcov']` and `coverageThreshold.global` of 80 for lines, branches, functions and statements. Each package spreads it and adds its own `testEnvironment` and transform. Running Jest per package (`pnpm -r --if-present test`) means a well-tested backend cannot hide a poorly tested frontend. _Alternative:_ one root Jest with `projects`, rejected because its threshold is global across packages. The base also sets `watchman: false`: found during apply, a broken local watchman makes Jest exit 0 without running any test, which would let the gate pass silently.

**`packages/contracts` now.** A types-only package (`@card-checkout/contracts`, `private`, `"types": "./src/index.ts"`, a `typecheck` script, no build, no tests) so lint, typecheck and the workspace have a real member from the first PR. It has no `test` script; `--if-present` skips it.

**CI.** `.github/workflows/ci.yml` on `pull_request` to `main` and `push` to `main`, one job on `ubuntu-latest`: checkout → `pnpm/action-setup` (reads `packageManager`) → `actions/setup-node` with `node-version-file: .nvmrc` and pnpm cache → `pnpm install --frozen-lockfile` → `format:check` → `lint` → `typecheck` → `test`. `permissions: contents: read` and a `concurrency` group that cancels superseded runs on the same branch. Actions are pinned to their current major tags. _Alternative:_ a matrix of separate jobs, rejected because it repeats the install for a small repo.

**Local PostgreSQL.** `docker-compose.yml` with one `postgres` service on a pinned major Alpine tag (confirmed on Docker Hub during apply), port `5432`, a named volume, and a `pg_isready` healthcheck. User, password and database are local-only values (`app` / `app` / `card_checkout`) and appear in `.env.example` as `DATABASE_URL=postgresql://app:app@localhost:5432/card_checkout`. They are not secrets: the container only listens locally and never runs outside a developer machine.

**Environment template.** Root `.env.example` lists the backend and frontend variables from `docs/architecture.md` section 5, with empty values for `PAYMENT_*` keys and the sample fee values filled in. The existing `.gitignore` already ignores `.env` and `.env.*` (except `.env.example`) at any depth.

## Risks / Trade-offs

- [Node 26 not installed locally] → `.nvmrc` and `engines` make the mismatch explicit; the apply step installs Node 26 with the developer's version manager before running scripts.
- [Coverage gate cannot be proven by a real package yet, since no package has tests] → verify it during apply with a temporary package that fails and then passes the threshold, deleted before commit; the first backend change proves it for real.
- [`projectService` type-aware lint is slower] → acceptable at this repo size; it catches unhandled promises and unsafe `any`, which matter for payment code.
- [Prettier reformats existing Markdown in `docs/` and `openspec/`] → run `prettier --write .` once in this change so later PRs only show real diffs.
