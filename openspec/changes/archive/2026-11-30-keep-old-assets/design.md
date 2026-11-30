# Design

## Context

- `SiteDeployment` (a CDK `BucketDeployment`) leaves `prune` at its default, `true`, so it runs `aws s3 sync --delete`.
- Vite names each script after its content. The sandbox tokenizer is a separate script, loaded with `import()` on the first tokenization. If it fails to load, `makeTokenizer` returns `network`.
- Only a deploy that changes the tokenizer's content renames it, so most deploys don't cause the failure.
- The cause is confirmed from three facts: the log of a deploy shows the old tokenizer being deleted, its URL now answers 403, and the code turns a failed load into `network`. It was not reproduced in a browser.
- `index.html` is served without `Cache-Control`, so a browser may reuse an older copy that points to a deleted main script.

## Goals / Non-Goals

**Goals:**

- A page from an earlier build finds every file it needs, including the main script of a cached `index.html`.

**Non-Goals:**

- Making old pages pick up the new build.

## Decisions

### Keep old files: `prune: false`

It covers every hashed file, present and future, in one property. The test asserts `Prune: false` on the only `Custom::CDKBucketDeployment` resource of the synthesized stack.

Alternatives:

- **Reload the page when the script fails to load:** rejected. The card typed by the customer would be lost (it is never stored), and it needs a guard against reload loops.
- **Bundle the tokenizer in the main script:** rejected. It fixes only this file, a cached `index.html` still breaks, and fake builds would download the encryption library.
- **Download the tokenizer when the checkout opens:** rejected. It shortens the window without closing it.

## Risks / Trade-offs

- [Old files accumulate] → At most about 0.6 MB per deploy, a negligible cost. An expiry by age is not used: the sync doesn't upload unchanged files again, so it would delete fonts and images still in use.
- [A file removed from the frontend stays reachable by its URL] → Builds hold no secrets. A file that must go has to be deleted by hand.
- [An old page runs old code] → As today until it is reloaded. The API decides prices, stock and payment.
- [The change can't be seen on the live site right away] → Its own deploy changes no frontend file, so it would delete nothing either way. Retention shows on the next deploy that renames one.

## Migration Plan

Merging deploys an in-place update of the site deployment. Reverting the property restores the deletion, and that deploy removes the accumulated files.
