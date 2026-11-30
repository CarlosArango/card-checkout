# Tasks

## 1. NAT instance

- [x] 1.1 Use `t4g.micro` and update the size and cost in `docs/architecture.md`. Verify: the stack test asserts one `t4g.micro` instance and no NAT gateway
- [x] 1.2 Allow inbound traffic only from the VPC. Verify: a test asserts the security group's whole inbound list, and fails with the current template
- [x] 1.3 Make the instance depend on its subnet's internet route. Verify: a test asserts both dependencies by resource type, and fails with the current template

## 2. Integration

- [x] 2.1 Run lint, format, typecheck, all tests with coverage, and synth without credentials. Verify: everything passes and `infra/cdk.context.json` does not exist

## Workflow follow-up

- Archive the change inside the PR after CI passes.
- Merge only with the owner's explicit approval, because merging deploys.
