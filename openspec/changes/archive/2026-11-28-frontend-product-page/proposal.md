# Proposal

## Why

The frontend has a design system but no pages: the app still opens on the design system preview. Steps 1 and 5 of the purchase flow need a place to pick a product and see its price, fees and stock before paying, and the later checkout pages need the router, the Redux store and the API client that this change sets up.

The database seeds three products, so the app opens on a small store that lists them, and each product gets its own page (decided with the user; this changes the routes table in `docs/architecture.md`).

## What Changes

- **App shell:**
  - React Router with a layout (header with the `tiendita.` logo linking to the store) and a not-found page;
  - the Redux store with the RTK Query base API, reading the API URL from `VITE_API_URL`;
  - API errors mapped to a `UiError` kind (`network | not-found | validation | conflict | server | gateway`).
- **Store page (`/`):** the products as cards with photo, name, price and a stock sticker, each linking to its product page. Skeletons while loading, an empty message, and an error with Retry.
- **Product page (`/products/:id`):**
  - photo, name, description, price, stock and the delivery fee from the API;
  - a bottom bar with the price and **Pay with card**, which opens the checkout route over the product;
  - a skeleton while loading, an error with Retry, a "not available" page for unknown ids;
  - a sold-out product shows the button disabled with its reason;
  - stock is fetched again every time the page opens, so step 5 shows the updated stock.
- **Checkout route (`/products/:id/checkout`):** registered now as the modal over the product page. Its content is a placeholder that `frontend-checkout` replaces with the card and delivery form.
- **ProductImage** in the design system: shows the product photo, or a quiet placeholder tile when the file is missing. No photos ship in this change; dropping WebP files into `apps/frontend/public/images/products/` later needs no code change.
- **The design system preview is removed**; the store becomes the app's root.
- **Local setup:** `.env.example` gets `VITE_API_URL=http://localhost:3000/api/v1`, and the frontend reads the repository root `.env`.

**Out of scope:** the card and delivery form, tokenization, acceptance tokens, the summary, payment and status pages, `checkoutSlice` and its persistence, real product photos, quantity selection, favorites.

## Capabilities

### New Capabilities

- `storefront`: the store and product pages of the web app: listing products, showing one product with its fees and stock, loading and error states, and opening the checkout from a product.

### Modified Capabilities

- `design-system`: adds a requirement for product images that fall back to a placeholder.
- `local-dev-environment`: the "Frontend runs locally" requirement now also covers reading the API URL from the root `.env`.

## Impact

- **New dependencies (pnpm catalog, exact versions from the architecture):** `@reduxjs/toolkit` 2.15.0, `react-redux` 9.3.1, `react-router` 8.5.3.
- **Code:** `apps/frontend/src/{app,infrastructure,domain,pages}`, a new `ProductImage` in `src/design-system`; `src/design-system/preview` and the old `App` are removed. Vite and Jest configs change (API URL constant, a jsdom environment with `fetch`).
- **Docs:** `docs/architecture.md` (routes table, pages layout, `UiError` kinds) and the README (running the frontend against the local API).
- **Backend:** unchanged. The frontend uses the existing `GET /products` and `GET /products/:id`; `CORS_ORIGIN` already allows `http://localhost:5173`.
