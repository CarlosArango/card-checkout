# Tasks

## 1. Role trust

- [x] 1.1 Trust the immutable subject in `GithubOidcStack` through a `repositorySubject` prop, using one shared constant in `bin/app.ts` and the tests, and document in the README where to read the prefix if the repository is recreated. Verify: the updated test asserts the literal subject and fails with the old form

## 2. One-time setup

- [ ] 2.1 Add the `bootstrap` script and correct the README's one-time setup: the bootstrap command with its context, the placeholder URL for fake mode, and `AWS_DEPLOY_ROLE_ARN` set last. Verify: a test covers both scenarios of "One-time setup commands run as documented", and, after removing `apps/frontend/dist`, `infra/build` and `infra/dist`, the one-time commands run in README order without credentials reach the missing-credentials error

## 3. Budget

- [ ] 3.1 Raise the budget to USD 30 in the stack and in `docs/architecture.md`. Verify: the updated test asserts USD 30 and 80%

## 4. Integration

- [ ] 4.1 Run lint, format, typecheck, all tests with coverage, and synth without credentials. Verify: everything passes and `infra/cdk.context.json` does not exist

## Workflow follow-up

- Archive the change inside the PR after CI passes.
- Bootstrap and deploy only with the owner's explicit approval.
