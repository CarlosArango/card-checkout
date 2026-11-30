# Proposal

## Why

A deploy deletes every frontend file that the new build doesn't have. The payment script is a separate file that the page downloads only when the customer continues with a card, so a page opened before a deploy that renamed it asks for a deleted file. The customer sees "We couldn't reach the payment gateway" until they reload the page.

## What Changes

- Frontend deploys keep the files of earlier builds in the bucket instead of deleting them.
- `docs/architecture.md` records it.

### Out of scope

- `Cache-Control` headers for `index.html` and the assets.
- How the payment script is loaded, and the error message shown when it can't be.
- Restoring files that earlier deploys already deleted.
- Removing old files from the bucket.
- Compatibility of old pages with a changed API.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cloud-deployment`: a frontend deploy keeps the files of earlier builds.

## Impact

- One property of the site deployment in `infra/lib/card-checkout-stack.ts`, and its test.
- No frontend, API, dependency or data change. No AWS resource is added or replaced.
- The bucket grows by the files each build changes: at most about 0.6 MB per deploy today.
