# Design

## Context

- **Frontend today:** `apps/frontend` has the Tiendita design system, `formatCop`, and an `App` that renders the design system preview. It has no router, store or API client.
- **Architecture:** `docs/architecture.md` §4 fixes:
  - RTK Query for server state, with endpoints injected per page;
  - pages that never import each other;
  - the `UiError` kinds;
  - skeletons and a delayed spinner;
  - the routes table.
- **Routes change:** the user chose a store at `/` with one page per product, so the routes table changes. The checkout routes move under the product.
- **API:** the backend already serves the data:
  - `GET /api/v1/products` returns `ProductResponse[]`;
  - `GET /api/v1/products/:id` returns `ProductDetailResponse`, which adds `baseFeeInCents` and `deliveryFeeInCents`;
  - an unknown id answers 404 `ProductNotFound`, and a malformed id answers 400.
  - The response types live in `@card-checkout/contracts`.
- **Product images:** the seeded image URLs are `/images/products/<name>.webp`, served by the frontend from `public/`. No such files exist yet.

## Goals / Non-Goals

**Goals:**

- The app shell (router, store, API client and error mapping) that the checkout, summary and status pages will reuse unchanged.
- Store and product pages that meet the storefront spec at 375 px and 1024 px.
- Tests that run the real router, store and RTK Query against a stubbed `fetch`.

**Non-Goals:**

- `checkoutSlice`, persistence and route guards. They arrive with the checkout, when there is checkout data to guard.
- Server-side rendering, prefetching and code splitting. Four small routes don't need them.

## Decisions

### Routes

| Route                                   | Element                                                                                           |
| --------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `/`                                     | `CatalogPage` (the store)                                                                         |
| `/products/:productId`                  | `ProductPage`, which renders an `<Outlet>` for its child                                          |
| `/products/:productId/checkout`         | `CheckoutPage`, the "Card and delivery" modal (a placeholder here, filled by `frontend-checkout`) |
| `/products/:productId/checkout/summary` | reserved for `frontend-checkout`                                                                  |
| `/transactions/:id`                     | reserved for `frontend-summary-and-status`                                                        |
| `*`                                     | `NotFoundPage`                                                                                    |

- **Router setup:** `createBrowserRouter` with a root `AppLayout`, which holds the header with the logo linking to `/` and a `<main>` with the `<Outlet>`. `src/app/routes.tsx` exports the route objects, so tests build a `createMemoryRouter` from the same definitions.
- **Why the checkout is a child route of the product:** the modal renders over the product page, the URL survives a refresh, and closing the modal is plain navigation back to the parent.
- **Focus return:** the Modal's focus trap restores focus to the element that had it on open, which is the Pay with card button.
- **Package:** React Router 8 ships everything in `react-router`; no `react-router-dom`.

### Store and base API

- **Store:** `src/app/store.ts` exports `makeStore()`, which calls `configureStore` with the `baseApi` reducer and middleware and sets `devTools: __DEV__` (see the build-time constants below). It also exports the `RootState` and `AppDispatch` types. `main.tsx` creates one store, and every test creates its own.
- **Base API:** `src/infrastructure/api/baseApi.ts` calls `createApi`:
  - `fetchBaseQuery` with `baseUrl: __API_URL__` and a 10 s `timeout`;
  - `tagTypes: ['Product']`;
  - no endpoints of its own.
- **Endpoints per page:**
  - `pages/catalog/api.ts` injects `listProducts`, which provides the `Product` list tag;
  - `pages/product/api.ts` injects `getProduct`, which provides `Product/<id>`.
  - `frontend-checkout`'s `createTransaction` will invalidate both.
- **Fresh stock:** both pages call their query with `refetchOnMountOrArgChange: true`. Opening the page always refetches, which covers step 5 without waiting for the checkout's tag invalidation.

### `UiError`

`src/infrastructure/api/uiError.ts` exports `toUiError(error): UiError`, a pure function:

| RTK Query error                | `UiError.kind` |
| ------------------------------ | -------------- |
| `FETCH_ERROR`, `TIMEOUT_ERROR` | `network`      |
| 404                            | `not-found`    |
| 400, 422, `PARSING_ERROR`      | `validation`   |
| 409                            | `conflict`     |
| 502, 504                       | `gateway`      |
| other 5xx and anything else    | `server`       |

- **`not-found`:** a new kind, added to the architecture's list, because a missing product needs a different screen from a server failure.
- **Malformed product id:** the product page treats `not-found` and `validation` the same way, as "This product isn't available".

### API URL as a build-time constant

- **The problem:** ts-jest compiles to CommonJS, where `import.meta` is a syntax error, so code that reads `import.meta.env.VITE_API_URL` cannot be tested.
- **Vite side:**
  - `vite.config.ts` sets `envDir: '../..'`, so the frontend reads the repository root `.env`;
  - it loads the env with `loadEnv` and throws `VITE_API_URL is required` when the value is empty;
  - it defines `__API_URL__` as that value.
- **Types and tests:** `src/vite-env.d.ts` declares the global, and `jest.config.mjs` sets `globals.__API_URL__` to `http://api.test/api/v1`.
- **Dev tools flag:** `import.meta.env.DEV` in `store.ts` has the same problem. It becomes a second define, `__DEV__`.
- **Alternative rejected:** a `config.ts` module swapped in Jest by `moduleNameMapper`. It hides the real module from tests and adds a stub to keep in sync.

### `fetch` in Jest

- **The gap:** jest-environment-jsdom does not expose Node's `fetch`, `Request`, `Response` and `Headers`. RTK Query also needs an `AbortController` whose signal Node's `Request` accepts; jsdom's own signal is rejected.
- **The fix:** `src/test/jsdom-with-fetch.cjs` extends the jsdom environment and copies those five globals (plus `AbortSignal`) from Node into the test global.
- **Stubbing:** tests use `jest.spyOn(globalThis, 'fetch')` with real `Response` objects, through a small `mockApi({ '/products': [...], '/products/<id>': ... })` helper that also answers 404, 500 and network failures.
- **MSW stays out:** the architecture left it out, and a helper of about 30 lines covers two GET routes.

### Test rendering

`src/test/renderApp.tsx` renders the real app at a given URL and returns Testing Library's queries plus the router:

- `makeStore()`;
- `createMemoryRouter(routes, { initialEntries: [url] })`;
- `<Provider>` and `<RouterProvider>`.

Page tests drive the whole app this way instead of rendering pages in isolation, so routing, the store and RTK Query are covered by the same tests.

### Stock label

- **The rule:** `src/domain/stock.ts` exports `stockLabel(stock)`, which returns `{ kind: 'low', text: 'Only N left' }`, `{ kind: 'sold-out', text: 'Sold out' }` or `null`. The low-stock threshold, 5, lives there.
- **The component:** `StockBadge` maps the result to `Badge`. It lives in each page that shows stock: two small copies, because pages can't import each other and two uses don't justify a shared module yet (DRY on the third).

### ProductImage

ProductImage is a design-system component: product-agnostic, it takes `src`, `alt`, an optional `priority`, a `tone` (`canvas` by default, `surface` when the image sits on the canvas page, as on the product page) and a `className`.

- **Photo:** an `<img>` with `width` and `height` of 800 and the `aspect-[4/3] w-full rounded-photo object-cover` classes, plus `fetchPriority="high"` or `loading="lazy"`.
- **Fallback:** on `error`, it swaps to a `role="img"` tile with the same `aria-label`, on the tone's background, holding a decorative bag icon.
- **Why the frontend serves the images:** the seeded URLs are relative, and real WebP photos can be added to `public/images/products/` later with no code change.

### Page layout (Tiendita)

- **Store:**
  - a title "Shop" with a muted line;
  - a grid of cards: 1 column on phones, 2 from `md`, 3 from `lg`;
  - each card is a surface card with the soft shadow, holding the image, the stock sticker over its bottom-left corner, the name and the price;
  - the whole card is one link, with the focus ring on the card.
- **Product, phone:**
  - the image tile with the sticker, then the centered name, description, a divider and the delivery line ("Delivered to your door · $ 8.000" with the truck icon);
  - a `fixed` bottom bar with the price and "Fees shown before paying" on the left and Pay with card on the right, with `pb-[max(…,env(safe-area-inset-bottom))]`;
  - the page reserves bottom padding so nothing hides behind the bar.
- **Product, from `lg`:** two columns, with the image on the left and the details and an inline price and button on the right. The bar becomes static.
- **Skeletons:** shaped like the cards and the product layout. The spinner is not used, because skeletons cover these loads.

### Checkout placeholder

`pages/checkout/CheckoutPage.tsx` renders the `Modal`:

- **Content:** title "Card and delivery", with `open` always true while the route is active.
- **Closing:** `onClose` navigates to `..` (relative to the route), which returns to the product.
- **Body:** a short muted line saying the card form comes next.

`frontend-checkout` replaces only the body and adds the summary route.

### Preview removal

`src/design-system/preview/` and `src/app/App.tsx` are deleted, and `main.tsx` renders the store `Provider` and `RouterProvider`. The preview remains in git history and in the published artifact. Keeping it at a hidden route would be code nobody maintains.

## Risks / Trade-offs

- **[Risk] React Router 8.5.3 is four days old.** → It is the version the architecture pinned after checking npm. If tests show a regression, pin the previous 8.5.x patch in the catalog and note it in the architecture doc.
- **[Risk] Copying Node globals into jsdom can drift between Jest versions.** → The environment file is tiny and only used by tests. A failing import shows up at once as every page test failing.
- **[Trade-off] No photos ship, so every product shows the placeholder tile.** → Agreed with the user. The tile keeps the layout, and photos can be added without code.
- **[Trade-off] The checkout modal ships with placeholder content.** → It lets this change test the route, the focus return and the URL behavior now. The next change only swaps the body.
- **[Risk] jsdom has no layout, so the fixed bar and two columns can't be measured in tests.** → Tests assert the responsive classes, and the pages are checked by eye at 375 px and 1024 px against the local API.
