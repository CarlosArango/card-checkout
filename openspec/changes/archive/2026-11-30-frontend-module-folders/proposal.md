# Proposal

## Why

In the frontend, a module and its test sit side by side in flat folders, so folders such as `domain/` list every file twice and get harder to scan as they grow. Grouping each tested module with its test keeps related files together.

## What Changes

- In `apps/frontend/src`, outside `pages/`, the 25 modules that have a test each get their own folder: `<name>/<name>.ts(x)`, `<name>.test.ts(x)` and an `index.ts` that re-exports the module.
- Other modules import the folder, never the file inside it. `vite.config.ts` is the exception: it needs the file path.
- `docs/architecture.md` states the convention.

### Out of scope

- `pages/`, which stays flat.
- Modules that are a single file: a folder and an `index.ts` would add nothing.
- `test/`, `tokens/`, and tests that cover several modules.
- The backend, the infrastructure and any change in behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a pure refactor, so the change sets `skip_specs: true`.

## Impact

- Files move and relative imports change in `app`, `design-system`, `domain`, `infrastructure` and `state`.
- `apps/frontend/vite.config.ts` imports `paymentConfig` from its new path.
- No API, dependency or runtime change.
