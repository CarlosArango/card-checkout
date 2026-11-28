# Proposal

## Why

The frontend does not exist yet, and every remaining page (product, checkout, summary, status) needs the same visual language and accessible building blocks. Building the tokens and base components first gives those pages one place to get colors, type, focus states, loading states and the modal. It also closes the architecture doc's open item: a formal design system with an AA contrast check of every color pair.

## What Changes

- **New `apps/frontend` package:**
  - Vite 8, React 19, Tailwind 4 through `@tailwindcss/vite`;
  - Jest 30 with jsdom, Testing Library and `jest-axe`;
  - `dev`, `build`, `preview`, `typecheck` and `test` scripts;
  - ESLint for browser code with the React hooks rules.
- **New visual direction, "Tiendita":** it replaces "Mercado Fino" in `docs/architecture.md`. It was reviewed on a design canvas and chosen for being more minimalist and friendly:
  - white cards on a warm gray canvas, with large rounded corners and one soft shadow;
  - near-black ink, one strawberry accent for the main action, and solid ink pills for selected options;
  - the Figtree font, round buttons and icon buttons;
  - one playful detail: a tilted butter-yellow stock sticker with a small heart.
- **Tokens** in `src/design-system/tokens/tokens.css`: a single layer of semantic Tailwind `@theme` tokens covering colors, the Figtree font (self-hosted variable font), radii and the soft shadow. Every text pair passes AA, and input borders reach 3:1.
- **Components** in `src/design-system/components/`: Button, IconButton, Chip (with a single-choice ChipGroup), Input, Field, Modal, Backdrop, Skeleton, Spinner, Alert, Badge, Price and CardBrandLogo.
- **Hooks** in `src/design-system/hooks/`: `useFocusTrap` and `useDelayedFlag`.
- **`formatCop`** in `src/domain/money.ts`: formats integer cents as Colombian pesos, used by Price.
- **Automatic checks:**
  - a test computes the WCAG contrast of every token pair the components use;
  - every component passes `jest-axe`;
  - a lint rule stops `design-system` from importing Redux, the store or pages.
- **Temporary preview page:** the app renders a page showing every component and state. `frontend-product-page` replaces it.

**Out of scope:** Redux, the router, the API client and any real page (later changes); visual regression tests; dark mode.

## Capabilities

### New Capabilities

- `design-system`: the frontend's tokens, contrast rules, interaction states and the behavior and accessibility of each base component.

### Modified Capabilities

- `local-dev-environment`: the frontend runs locally with one command.

## Impact

- **New package:** `apps/frontend`, picked up automatically by the root `lint`, `typecheck` and `test` scripts and by CI.
- **Catalog additions, pinned exact:**
  - runtime: react, react-dom, `@fontsource-variable/figtree` 5.3.0;
  - build: vite, `@vitejs/plugin-react`, tailwindcss, `@tailwindcss/vite`;
  - tests: `jest-environment-jsdom`, the Testing Library packages, jest-axe;
  - types: `@types/react`, `@types/react-dom`, `@types/jest-axe`;
  - lint: `eslint-plugin-react-hooks`.
- **Shared config:** `eslint.config.mjs` gets browser globals and the hooks rules for the frontend.
- **Docs:** the README (run the frontend) and `docs/architecture.md` (the design section rewritten for Tiendita, the component list with IconButton and Chip, the contrast check done, `formatCop`).
- **No backend changes.**
