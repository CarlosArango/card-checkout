# CLAUDE.md

Mobile-first SPA and API to buy a product paying by card through a payment gateway sandbox.

- Read `docs/architecture.md` before designing anything. It is the source of truth for stack, structure and decisions.
- Work spec-first with OpenSpec: propose a change (`openspec/changes/`), get it approved, apply it, archive it. One change = one feature branch = one PR.
- Everything in English: code, comments, docs, commits, PRs.
- Never write the payment gateway company's name anywhere. Use generic names (`payment-gateway`, `PAYMENT_*`).
- Gateway calls always use the sandbox. Secrets live in `.env` (ignored) or AWS SSM, never in the repo.
- Card number, CVC and card token never enter Redux or storage. Card number and CVC never reach our API; the card token only passes through it to the gateway and is never stored, logged or returned.
- Fees and totals are computed only in the backend. Money is integer cents (COP).
- Backend: business logic only in use cases and entities; controllers just map HTTP. Errors flow through `Result`, not exceptions.
- Frontend: a page never imports from another page; `design-system` does not know Redux.
- Keep Jest coverage above 80% (enforced in CI).
- Pin exact versions in the pnpm catalog; commit the lockfile.
- YAGNI, DRY (abstract on the third repetition), KISS. Comment only complex code.
