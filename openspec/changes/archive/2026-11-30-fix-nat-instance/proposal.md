# Proposal

## Why

The first deploy failed. The NAT instance (`t4g.nano`, 512 MB) ran out of memory while installing the package it needs to forward traffic, so the migrate function could not reach AWS or the internet and timed out. The rollback then got stuck, because the internet gateway can't be detached while the NAT instance still has a public address. Looking into it also showed that the NAT instance accepts all traffic from the internet.

## What Changes

- The NAT instance becomes a `t4g.micro` (1 GB).
- Its security group accepts traffic only from inside the VPC.
- It depends on its subnet's internet route, so it is created after the route and deleted before the route and the gateway attachment.
- The architecture document states the new size and cost, about USD 3 more per month.

Out of scope: a managed NAT Gateway, a prebuilt NAT image, several NAT instances, VPC endpoints, changing the budget, and any deploy.

Delivered as one branch (`fix/nat-instance`) and one PR.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cloud-deployment`: adds what the private functions' way out to the internet must guarantee.

## Impact

- `infra/lib/card-checkout-stack.ts`, its test and `docs/architecture.md`.
- No application code, dependency or workflow changes. The app stack is not deployed, so nothing is replaced.
- Merging deploys: `AWS_DEPLOY_ROLE_ARN` is set, so the merge needs the owner's explicit approval.
