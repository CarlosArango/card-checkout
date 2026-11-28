# quality-gates Specification

## Purpose

Defines the automatic checks that every pull request and every push to main must pass, so broken formatting, lint errors, type errors, failing tests or low coverage never reach main.

## Requirements

### Requirement: CI runs on pull requests and main

The CI pipeline SHALL run on every pull request targeting `main` and on every push to `main`, and SHALL report a single pass or fail status for the commit.

#### Scenario: Pull request opened

- **WHEN** a pull request targeting `main` is opened or updated
- **THEN** the CI pipeline runs against the pull request's head commit and reports its status on the pull request

#### Scenario: Push to main

- **WHEN** a commit is pushed to `main`
- **THEN** the CI pipeline runs against that commit

### Requirement: Dependencies install reproducibly

CI SHALL install dependencies from the committed lockfile without modifying it, and SHALL fail if the lockfile is missing or out of date with the manifests.

#### Scenario: Lockfile out of date

- **WHEN** a package manifest declares a dependency that the lockfile does not match
- **THEN** the install step fails and the pipeline reports failure

### Requirement: Formatting is enforced

CI SHALL fail when any tracked source or config file does not match the shared formatter's output.

#### Scenario: Unformatted file

- **WHEN** a commit contains a file that differs from its formatted version
- **THEN** the format check fails and names the offending file

### Requirement: Lint is enforced

CI SHALL fail when the shared lint rules report any error in any workspace package.

#### Scenario: Lint error

- **WHEN** a workspace package contains code that violates a lint rule at error level
- **THEN** the lint step fails and reports the file and rule

### Requirement: Types are checked

CI SHALL fail when type checking reports any error in any workspace package, using the shared strict TypeScript configuration.

#### Scenario: Type error

- **WHEN** a workspace package contains a type error
- **THEN** the typecheck step fails and reports the file and error

### Requirement: Tests and coverage threshold are enforced

CI SHALL run every workspace package's tests and SHALL fail when any test fails or when a package's coverage is below 80% for lines, branches, functions or statements.

#### Scenario: Failing test

- **WHEN** any test in any workspace package fails
- **THEN** the test step fails

#### Scenario: Coverage below threshold

- **WHEN** a package's tests pass but its line, branch, function or statement coverage is below 80%
- **THEN** the test step fails and reports which metric is below the threshold

#### Scenario: Coverage at or above threshold

- **WHEN** all tests pass and every coverage metric is at least 80%
- **THEN** the test step passes

### Requirement: Same checks run locally

Developers SHALL be able to run each CI check locally with one root command per check, producing the same result as CI.

#### Scenario: Running checks locally

- **WHEN** a developer runs the root `format:check`, `lint`, `typecheck` or `test` script
- **THEN** the check runs across all workspace packages and exits non-zero on the same conditions that fail CI

### Requirement: Database tests run in CI

CI SHALL provide a PostgreSQL database of the same major version as local development, so tests that need a database run on every pull request and push to `main` and count toward the coverage threshold.

#### Scenario: Pull request with database tests

- **WHEN** CI runs the test step
- **THEN** a PostgreSQL database is reachable by the tests and the database tests run instead of being skipped

#### Scenario: Database not reachable

- **WHEN** the tests that need a database cannot connect to it
- **THEN** the test step fails rather than skipping them

### Requirement: The infrastructure is checked in CI

CI SHALL synthesize the CDK app and run the infra tests, with the same coverage threshold as the other packages, on every pull request and push to `main`. Synthesis SHALL need no AWS credentials.

#### Scenario: Broken stack

- **WHEN** a pull request makes the CDK app fail to synthesize
- **THEN** CI fails
