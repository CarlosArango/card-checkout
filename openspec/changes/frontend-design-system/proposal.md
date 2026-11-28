# Proposal

## Why

The frontend does not exist yet, and every remaining page (product, checkout, summary, status) needs the same visual language and accessible building blocks. Building the tokens and base components first gives those pages one place to get colors, type, focus states, loading states and the modal. It also closes the architecture doc's open item: a formal design system with an AA contrast check of every color pair.

## What Changes

- **New `apps/frontend` package:**
  - Vite 8, React 19, Tailwind 4 through `@tailwindcss/vite`;
  - Jest 30 with jsdom, Testing Library and `jest-axe`;
  - `dev`, `build`, `preview`, `typecheck` and `test` scripts;
  - ESLint for browser code with the React hooks rules.
- **Tokens** in `src/design-system/tokens/tokens.css`: a single layer of semantic Tailwind `@theme` tokens for the "Mercado Fino" direction.
  - Covers colors, the Archivo font (self-hosted variable font), radius, borders and the flat offset shadow.
  - Adds a `line-strong` color for input borders, because the existing line color is only 1.2:1 on white, below the 3:1 that form controls need.
- **Components** in `src/design-system/components/`: Button, Input, Field, Modal, Backdrop, Skeleton, Spinner, Alert, Badge, Price and CardBrandLogo.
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
  - runtime: react, react-dom, `@fontsource-variable/archivo`;
  - build: vite, `@vitejs/plugin-react`, tailwindcss, `@tailwindcss/vite`;
  - tests: `jest-environment-jsdom`, the Testing Library packages, jest-axe;
  - types: `@types/react`, `@types/react-dom`, `@types/jest-axe`;
  - lint: `eslint-plugin-react-hooks`.
- **Shared config:** `eslint.config.mjs` gets browser globals and the hooks rules for the frontend.
- **Docs:** the README (run the frontend) and `docs/architecture.md` (the `line-strong` token, the contrast check done, `formatCop`).
- **No backend changes.**
