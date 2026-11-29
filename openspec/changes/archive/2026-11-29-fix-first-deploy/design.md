# Design

## Context

- GitHub's API reports `use_immutable_subject: true` for this repository, with the prefix `repo:CarlosArango@4949126/card-checkout@1475518702`. The role, its test and the spec all hold the older form, so CI could not notice.
- Every CDK command runs `infra/bin/app.ts`, including `bootstrap`, and the app requires three context values. The README passes none to `bootstrap`, and compiles nothing before it.
- The architecture estimates USD 20–25 a month. 80% of USD 10 is USD 8.

## Goals / Non-Goals

**Goals:** a first deploy that can be followed from the README, and tests that fail if the trust or the commands regress.

**Non-Goals:** supporting both subject forms, or reading the ids from GitHub at synth time.

## Decisions

- **Trust the exact immutable subject.** `StringEquals` on one full value. Trusting both forms would leave the mutable one open to someone who later takes over the repository's name, which is what the ids prevent. Turning immutable subjects off in GitHub would weaken the same protection.
- **Pass the ids explicitly in `bin/app.ts`.** The stack takes `repositorySubject`, GitHub's own `sub_claim_prefix` without `repo:`. The ids are public and only change if the repository is recreated. The test synthesizes with the same value, exported from one constant, and asserts the literal subject, so a wrong constant fails.
- **A `bootstrap` script instead of a longer README.** It follows `deploy:oidc` and `destroy`: bundle, compile, then `cdk`. The alternative, running `cdk bootstrap` outside `infra/`, needs no context but depends on the directory.
- **Check the README in a Jest test.** It reads the `infra` command lines and scripts; no command runs, so it needs no AWS credentials.
- **Budget of USD 30.** The alert fires at USD 24, inside the estimated range. It warns near the top of the expected cost rather than far below it.

## Risks / Trade-offs

- [The trust cannot be proven until GitHub presents a real token] → The prefix comes from GitHub's API for this repository, and the format, with the branch suffix unchanged, from [GitHub's OIDC reference](https://docs.github.com/en/actions/reference/security/oidc). The reference does not name the `workflow_run` event; its runs use the default branch, `main`, so the same subject is expected. The first run of the Deploy workflow is the proof, and a mismatch fails at the role assumption, before `CardCheckoutStack` is touched. The fix is then to correct the value and redeploy the OIDC stack by hand.
- [A recreated repository gets a new id] → The deploy fails closed. The README says where to read the new prefix.
- [A normal month can reach USD 24 and alert] → Accepted: it is one email, and the stack is destroyed after evaluation.
- [Once set, the role variable deploys every push to `main`] → The README sets it last, after the secrets.

## Migration Plan

None: neither stack is deployed. Reverting the PR restores the previous templates.
