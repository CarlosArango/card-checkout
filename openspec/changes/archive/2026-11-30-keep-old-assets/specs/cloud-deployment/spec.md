# Spec Delta

## ADDED Requirements

### Requirement: Open pages survive a deploy

A frontend deploy SHALL keep the files of earlier builds that the new build doesn't have, so a page loaded before the deploy can still download its scripts, styles and fonts. Files that both builds have under the same name SHALL be replaced by the new build's.

#### Scenario: Earlier files are kept

- **WHEN** the stack is synthesized
- **THEN** its only frontend deployment is set not to delete bucket files that are missing from the new build
