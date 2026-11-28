# Tasks

## 1. Dependencies and configuration

- [x] 1.1 Add `@reduxjs/toolkit` 2.15.0, `react-redux` 9.3.1 and `react-router` 8.5.3 to the pnpm catalog and the frontend dependencies; set `VITE_API_URL=http://localhost:3000/api/v1` in `.env.example`. Verify: `pnpm install --frozen-lockfile` passes after committing the lockfile.
- [x] 1.2 In `vite.config.ts`, read the root `.env` (`envDir`), fail with an error naming `VITE_API_URL` when it is empty, and define `__API_URL__` and `__DEV__`; declare both in `src/vite-env.d.ts` and set them as Jest globals. Verify: `build` passes with the variable set and fails naming it when it is unset.
- [x] 1.3 Add the `src/test/jsdom-with-fetch.cjs` test environment and the `mockApi` helper, with a test that stubs `GET /products` and reads it through `fetch`. Verify: the test passes.

## 2. App shell

- [x] 2.1 Write `toUiError` with a test per row of the mapping table in the design. Verify: the tests pass.
- [x] 2.2 Write `baseApi`, `makeStore` and the routes with `AppLayout` and `NotFoundPage`; render them from `main.tsx`; add `renderApp`; delete the design system preview and the old `App`. Tests: an unknown route shows the not-found message with a link to `/`, the logo links to `/`, and an axe check on the not-found page. Verify: the tests pass, and no file imports `preview`.

## 3. Domain and design system

- [x] 3.1 Write `stockLabel` in `src/domain/stock.ts`, with tests for 0, 1, 5, 6 and 12 units. Verify: the tests pass.
- [x] 3.2 Add `ProductImage` to the design system, with tests for the photo, the fallback after an `error` event, priority versus lazy loading, and axe. Verify: the tests pass.

## 4. Store page

- [x] 4.1 Inject `listProducts` and build `CatalogPage`:
  - cards that link to `/products/:id`, with price and `StockBadge`;
  - the responsive grid;
  - skeletons, the empty message, and an error with Retry.

  Tests: one per storefront scenario for listing, stock labels, loading, empty, network failure and retry, plus axe. Verify: the tests pass.

## 5. Product page

- [x] 5.1 Inject `getProduct` and build `ProductPage`:
  - the heading, description, price, stock badge and delivery fee;
  - the "fees shown before paying" line;
  - the phone bottom bar and the wide two-column classes;
  - `refetchOnMountOrArgChange`.

  Tests: product details, phone and wide layout classes, a fresh request on reopening, and axe. Verify: the tests pass.

- [x] 5.2 Add the product loading skeleton, "This product isn't available" for 404 and 400 with a link to `/`, the error with Retry for network and server failures, and the sold-out disabled button with its reason. Verify: one test per scenario passes.
- [x] 5.3 Add the `checkout` child route with the placeholder `CheckoutPage` modal. Tests: Pay with card opens the "Card and delivery" dialog at `/products/<id>/checkout`, closing returns to `/products/<id>` with focus on the button, opening the checkout URL directly shows the dialog over the product, and axe on the open dialog. Verify: the tests pass.

## 6. Docs and checks

- [ ] 6.1 Update `docs/architecture.md`: the routes table, the pages layout (`catalog`, `product`, `checkout`, `not-found`), the `not-found` `UiError` kind, and the build-time API URL. Update the README so running the frontend mentions the API and `VITE_API_URL`. Verify: the docs match the code.
- [ ] 6.2 Run the frontend against the local API and check the store, a product, a sold-out product (stock set to 0 in the dev database), an unknown id, the checkout modal and the API-down error at 375 px and 1024 px. Verify: screenshots of each state.
- [ ] 6.3 Run format check, lint, typecheck, tests with coverage over 80% in both packages, and the frontend build. Verify: all pass.

## Workflow follow-up

- Push `feat/frontend-product-page`, open the PR, and archive the change in the PR after CI passes; merge only when asked.
