# Spec Delta

## ADDED Requirements

### Requirement: Tests use a separate database

Tests that need a database SHALL use a dedicated test database, created automatically if missing, on the local PostgreSQL, and SHALL never read or write the development database.

#### Scenario: Running tests locally

- **WHEN** a developer runs the tests with the local PostgreSQL running
- **THEN** the tests run against the test database and the development database is unchanged

#### Scenario: Local PostgreSQL not running

- **WHEN** a developer runs the tests without the local PostgreSQL running
- **THEN** the tests fail with an error saying the database is unreachable
