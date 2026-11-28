# Proposal

## Why

Every later change (backend, frontend, infra) needs one shared toolchain and an automatic quality gate. Coverage above 80% is mandatory and scored, so CI must enforce it from the first feature PR onward instead of being checked by hand at the end.

## What Changes

- pnpm workspace at the repo root (`apps/*`, `packages/*`, `infra`) with a version catalog that pins exact versions, and a committed lockfile.
- Root scripts that run `lint`, `format:check`, `typecheck` and `test` across all workspace packages.
- Shared TypeScript base config (`tsconfig.base.json`, TypeScript 6.0.3, strict).
- ESLint (flat config, typescript-eslint) and Prettier at the root, shared by every package.
- Shared Jest base config with a global coverage threshold of 80% (lines, branches, functions, statements) that packages extend.
- `packages/contracts`: empty types-only package, so the workspace has a real member to lint and typecheck.
- GitHub Actions CI on pull requests and pushes to `main`: install with frozen lockfile, then format check, lint, typecheck and test with coverage.
- `docker-compose.yml` with a local PostgreSQL only, and a root `.env.example` with the generic variable names from `docs/architecture.md` and empty secret values.
- Node and pnpm versions pinned for local and CI use (`packageManager`, `engines`, `.nvmrc`).

**Out of scope:** `apps/frontend`, `apps/backend` and `infra` packages (created by their own changes); any application code or tests; deploy workflows; pre-commit hooks; Turborepo or Nx.

## Capabilities

### New Capabilities

- `quality-gates`: the automatic checks every pull request must pass (formatting, lint, types, tests and the 80% coverage threshold) and how they report failure.
- `local-dev-environment`: how a developer gets a working local setup (pinned toolchain, one-command install, local PostgreSQL, environment template without secrets).

### Modified Capabilities

None.

## Impact

- New root files: `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.base.json`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `jest.config.base.js`, `.nvmrc`, `.env.example`, `docker-compose.yml`, `.github/workflows/ci.yml`.
- New package: `packages/contracts`.
- Dev dependencies: TypeScript, ESLint, typescript-eslint, Prettier, Jest, ts-jest.
- Developers need Node 26 and pnpm (any version; it switches to 12.23.0 from `packageManager`) and Docker for the database.
