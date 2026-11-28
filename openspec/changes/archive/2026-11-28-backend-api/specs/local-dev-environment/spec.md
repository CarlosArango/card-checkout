# Spec Delta

## ADDED Requirements

### Requirement: API runs locally

A developer SHALL be able to apply the migrations to the development database and run the API locally with documented commands, using the values from `.env`.

#### Scenario: Fresh development database

- **WHEN** a developer runs the migrate command against an empty development database
- **THEN** the schema and seeded products are created

#### Scenario: Running the API

- **WHEN** a developer starts the API locally after migrating
- **THEN** `GET /api/v1/products` returns the seeded products and `/api/docs` shows the API documentation
