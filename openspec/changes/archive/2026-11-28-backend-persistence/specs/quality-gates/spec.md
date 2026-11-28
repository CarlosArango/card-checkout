# Spec Delta

## ADDED Requirements

### Requirement: Database tests run in CI

CI SHALL provide a PostgreSQL database of the same major version as local development, so tests that need a database run on every pull request and push to `main` and count toward the coverage threshold.

#### Scenario: Pull request with database tests

- **WHEN** CI runs the test step
- **THEN** a PostgreSQL database is reachable by the tests and the database tests run instead of being skipped

#### Scenario: Database not reachable

- **WHEN** the tests that need a database cannot connect to it
- **THEN** the test step fails rather than skipping them
