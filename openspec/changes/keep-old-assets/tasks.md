# Tasks

## 1. Site deployment

- [ ] 1.1 Set `prune: false` on `SiteDeployment`, with an infra test that the only frontend deployment doesn't prune, and record it in `docs/architecture.md`. Verify: the test fails without the property; coverage, lint, format, types, the CI synth and strict OpenSpec validation pass; and the template differs from main's only in that property.
