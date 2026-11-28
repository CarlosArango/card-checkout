# Tasks

## 1. Package

- [x] 1.1 Add the frontend packages to the pnpm catalog at the exact versions in the proposal and create `apps/frontend/package.json` with the `dev`, `build`, `preview`, `typecheck` and `test` scripts
- [x] 1.2 Add `tsconfig.json`, `vite.config.ts` (port 5173, strict), `index.html`, `src/main.tsx` (font and tokens imports) and `src/app/App.tsx`
- [x] 1.3 Add `jest.config.mjs` (jsdom, ts-jest, CSS stub, jest-dom and jest-axe setup, coverage exclusions) and a smoke test that renders `App`
- [x] 1.4 Extend `eslint.config.mjs`: browser globals and hooks rules for the frontend, plus the design-system import boundary
- [x] 1.5 Install, then confirm that root lint, typecheck and test pick up the package and that `build` writes `dist/`

## 2. Tokens

- [x] 2.1 Write `src/design-system/tokens/tokens.css` with the semantic `@theme` tokens, including `line-strong`, the focus ring, the radii and the soft shadow
- [x] 2.2 Write the contrast test over the declared pairs and the no-hex-outside-tokens test

## 3. Domain and hooks

- [x] 3.1 Write `formatCop` in `src/domain/money.ts` with tests
- [x] 3.2 Write `useDelayedFlag` and `useFocusTrap` with tests (fake timers; Tab wrap, initial focus, focus restore)

## 4. Components

Each component gets a test for its behavior and a `jest-axe` check.

- [x] 4.1 Button (primary and secondary variants, loading, disabled with a reason) and IconButton (floating and quiet variants, required label)
- [x] 4.2 Input and Field (label, hint, error, `aria-invalid`, `aria-describedby`)
- [x] 4.3 Modal and Backdrop (portal, dialog semantics, Escape, focus trap, inert background, focus return, responsive classes)
- [x] 4.4 Skeleton and Spinner (dimensions, hidden from assistive technology, delayed status)
- [x] 4.5 Alert, Badge (stock sticker), Price and CardBrandLogo
- [x] 4.6 Chip and ChipGroup (radio semantics, roving tabindex, arrow keys, click)

## 5. Preview, docs and checks

- [x] 5.1 Build `DesignSystemPreview` with every component and state, and check it in the browser at 375 px and 1024 px
- [x] 5.2 Update the README (run the frontend) and `docs/architecture.md` (the design section rewritten for Tiendita, IconButton and Chip in the component list, the contrast check done, `formatCop`)
- [x] 5.3 Run format check, lint, typecheck and tests with coverage over 80% for the frontend, then a build
