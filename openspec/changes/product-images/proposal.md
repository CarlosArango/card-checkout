# Proposal

## Why

The seeded products point to `/images/products/*.webp`, but those files were never added. On the deployed site every product image answers 403, and the pages show the fallback icon.

## What Changes

- Add an original illustration for each seeded product in `apps/frontend/public/images/products/`, under the names the seed already uses. They are 4:3, 1600×1200, WebP.

### Out of scope

- Real photographs, which can replace these files later under the same names.
- `srcset`, and any change to the pages, the seed or the infrastructure.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. The `storefront` and `design-system` specs already require product images, so the change sets `skip_specs: true`.

## Impact

- Three static files, about 41 KB in total, are copied into the frontend build and uploaded by the deploy.
- No code, API, dependency or infrastructure change.
