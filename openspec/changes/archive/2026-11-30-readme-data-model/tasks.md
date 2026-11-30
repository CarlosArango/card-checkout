# Tasks

## 1. Deployment guide

- [x] 1.1 Move the AWS guide to `docs/deployment.md`, link it from the README and point `infra/test/setup-commands.test.ts` at it, with a test for the link; verify the infra tests pass

## 2. README

- [x] 2.1 Write the architecture section, and verify its diagrams render and its claims match the code and `docs/architecture.md`
- [x] 2.2 Write the database section, and verify it against a freshly migrated database
- [x] 2.3 Write the API section, and verify its endpoints and status codes against the deployed OpenAPI JSON and that the public URLs answer 200
- [x] 2.4 Write the remaining sections with the measured coverage, and verify every internal link and anchor resolves, no instruction was lost and `pnpm format:check` passes
