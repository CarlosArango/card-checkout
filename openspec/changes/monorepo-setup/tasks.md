# Tasks

## 1. Toolchain and workspace

- [x] 1.1 Add `.nvmrc` (`26`) and root `package.json` (`private`, `packageManager: pnpm@12.23.0`, `engines.node >=26`); verify `node -v` reports 26 and `pnpm -v` at the root reports 12.23.0
- [x] 1.2 Add `pnpm-workspace.yaml` with `apps/*`, `packages/*`, `infra` and a catalog of exact versions for TypeScript, ESLint, `@eslint/js`, typescript-eslint, `globals`, Prettier, Jest and ts-jest; add them as root dev dependencies via `catalog:`; verify `pnpm install` succeeds and creates `pnpm-lock.yaml`
- [x] 1.3 Add `tsconfig.base.json` with the strictness flags from design.md; verify it through a package that extends it (task 2.1), since a base config with no inputs cannot be compiled on its own

## 2. Contracts package

- [x] 2.1 Create `packages/contracts` (`@card-checkout/contracts`, private, `types: ./src/index.ts`, `typecheck` script, `tsconfig.json` extending the base, empty-export `src/index.ts`); verify `pnpm typecheck` passes and lists the package

## 3. Lint and format

- [x] 3.1 Add `eslint.config.mjs` (`@eslint/js` recommended + typescript-eslint `recommendedTypeChecked` with `projectService`) and root `lint` script; verify `pnpm lint` passes, and fails on a temporary `const x: any = 1` in contracts (revert it)
- [x] 3.2 Add `.prettierrc`, `.prettierignore` and root `format` / `format:check` scripts; run `pnpm format` once; verify `pnpm format:check` passes, and fails on a temporarily misformatted file (revert it)

## 4. Tests and coverage gate

- [x] 4.1 Add `jest.config.base.mjs` (coverage on, `text-summary` + `lcov`, 80% global threshold for all four metrics) and root `test` script (`pnpm -r --if-present test`); verify `pnpm test` exits 0 with no test packages
- [x] 4.2 Verify the gate with a temporary package that extends the base: a fully covered test passes, an uncovered branch fails with the metric named, a failing test fails; delete the package and confirm `git status` shows no trace

## 5. Local environment

- [x] 5.1 Add `docker-compose.yml` (pinned Postgres Alpine tag confirmed on Docker Hub, port 5432, named volume, `pg_isready` healthcheck); verify `docker compose up -d` reaches healthy, a created table survives `docker compose restart`, then `docker compose down`
- [x] 5.2 Add `.env.example` with every variable from `docs/architecture.md` section 5 and the local `DATABASE_URL`; verify every `PAYMENT_*` key is empty and `git check-ignore .env apps/x/.env.local` reports both ignored

## 6. CI

- [ ] 6.1 Add `.github/workflows/ci.yml` (PRs and pushes to `main`, `contents: read`, concurrency cancel, pnpm + Node from `.nvmrc`, frozen-lockfile install, `format:check`, `lint`, `typecheck`, `test`); verify the run on the PR is green
- [x] 6.2 Document local setup and the root scripts in `README.md` (prerequisites, `pnpm install`, `docker compose up -d`, check commands); verify each documented command runs as written

## Workflow follow-up

- Open the PR from `chore/monorepo-setup` to `main` and merge after CI is green.
- Archive the change with `/openspec-archive-change` so `quality-gates` and `local-dev-environment` move to `openspec/specs/`.
