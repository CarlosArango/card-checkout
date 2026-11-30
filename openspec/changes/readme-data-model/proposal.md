# Proposal

## Why

The challenge asks for the data model, a Postman collection or public Swagger URL, and the test coverage in the README. The README lacks all three, and its setup and deployment detail hides the architecture from someone reading it for the first time.

## What Changes

- Reorganize the README: live links and contents, architecture, database, API, purchase flow, security, local setup, tests and coverage, deployment.
- **Architecture:** a system diagram, a stack table, a diagram of the backend's hexagonal layers, and the frontend and repository structure.
- **Database:** an entity-relationship diagram with every column, type, key and relation, and the constraints the diagram can't show.
- **API:** the public Swagger and OpenAPI JSON URLs, a table of the nine endpoints, the error codes and how to import the API into Postman.
- **Coverage:** the measured results of the three packages.
- Move the AWS setup, deploy and teardown guide to `docs/deployment.md`, linked from the README. The test that checks its commands reads it there.
- Remove the "Work in progress" note, and record that a payment event has reached the deployed site.

Out of scope: changes to the product's behavior, the database or the API, a Postman collection (the OpenAPI JSON imports into Postman), and automatic updates of the coverage numbers.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cloud-deployment`: the one-time setup commands live in `docs/deployment.md`, which the README links.

## Impact

- `README.md`, `docs/deployment.md`, `infra/test/setup-commands.test.ts`. It conflicts with `feat/friendlier-form`, which also edits the README.
- The URLs belong to the current deployment: if the stack is destroyed and created again, they change. The coverage numbers are from the day they were measured.
