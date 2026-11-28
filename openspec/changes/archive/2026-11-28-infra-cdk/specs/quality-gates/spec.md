## ADDED Requirements

### Requirement: The infrastructure is checked in CI

CI SHALL synthesize the CDK app and run the infra tests, with the same coverage threshold as the other packages, on every pull request and push to `main`. Synthesis SHALL need no AWS credentials.

#### Scenario: Broken stack

- **WHEN** a pull request makes the CDK app fail to synthesize
- **THEN** CI fails
