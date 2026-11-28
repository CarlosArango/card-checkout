# Design

## Context

`apps/frontend` does not exist. `docs/architecture.md` already fixes:

- **Stack:** React 19.3.1, Vite 8.4.0, Tailwind 4.3.5, Jest 30 with jsdom, Testing Library and jest-axe.
- **Folder layout:** `src/design-system/{tokens,components,hooks}`, `src/domain`.
- **Rule:** `design-system` does not know Redux.
- **Visual direction:** "Mercado Fino" (Archivo, 4 px radius, flat ink offset shadow). This change replaces it with "Tiendita", chosen after reviewing both on a design canvas; the architecture doc's design section is rewritten to match.
- **UI quality rules:** focus ring, hover on pointer devices only, delayed spinner, bottom-sheet modal, fields of at least 16 px, `jest-axe`.

Its open item is "formal design system (tokens + components + states) and AA contrast check of every pair".

Measured contrast of the Tiendita colors (WCAG relative luminance):

| Pair                               | Ratio  | Use            | Minimum |
| ---------------------------------- | ------ | -------------- | ------- |
| ink `#1F1D1C` on surface `#FFFFFF` | 16.8:1 | text           | 4.5     |
| ink on canvas `#F7F5F2`            | 15.4:1 | text           | 4.5     |
| white on primary `#C93D62`         | 4.85:1 | button text    | 4.5     |
| white on ink                       | 16.8:1 | selected chip  | 4.5     |
| muted `#6A6461` on surface         | 5.82:1 | secondary text | 4.5     |
| muted on canvas                    | 5.35:1 | secondary text | 4.5     |
| muted on line `#ECE8E4`            | 4.77:1 | disabled text  | 4.5     |
| ink on butter `#FFF0C2`            | 14.8:1 | stock sticker  | 4.5     |
| success `#2F7A55` on canvas        | 4.78:1 | alert text     | 4.5     |
| error `#B42D45` on surface         | 6.17:1 | error text     | 4.5     |
| error on canvas                    | 5.67:1 | alert text     | 4.5     |
| line-strong `#8C8682` on surface   | 3.59:1 | input borders  | 3       |
| line `#ECE8E4` on surface          | 1.2:1  | dividers only  | none    |

## Goals / Non-Goals

**Goals:**

- A frontend package that builds, lints, typechecks and tests in CI like the backend.
- Tokens and components the pages can use without restyling.
- Accessibility checked by tests: contrast ratios, axe and keyboard behavior.

**Non-Goals:**

- Redux, router, API client and pages.
- Visual regression testing and Storybook.
- Dark mode.

## Decisions

### Package setup

`apps/frontend` is an ESM package (`"type": "module"`):

- **Vite config:** `@vitejs/plugin-react` and `@tailwindcss/vite`.
- **TypeScript:** `tsconfig.json` extends the base with `jsx: react-jsx`, `moduleResolution: bundler`, the DOM libs and `types: ["vite/client", "jest", "@testing-library/jest-dom"]`.
- **Scripts:**
  - `dev`: `vite`, on port 5173 with `strictPort`;
  - `build`: `vite build`;
  - `preview`: `vite preview`;
  - `typecheck`: `tsc --noEmit`;
  - `test`: `jest`.

### Jest with ts-jest and jsdom

`jest.config.mjs` extends `jest.config.base.mjs`:

- `testEnvironment: 'jsdom'`;
- ts-jest for `.ts` and `.tsx`, with a test tsconfig that emits CommonJS;
- a `moduleNameMapper` that maps CSS imports to a stub;
- `setupFilesAfterEnv` loading `@testing-library/jest-dom` and the `jest-axe` matcher;
- coverage that excludes `src/main.tsx` and the preview page.

- **Why ts-jest:** it is what the backend uses, and the architecture rules out Vitest by fixing Jest.

### Tokens in Tailwind `@theme`

`tokens.css` does `@import "tailwindcss"` and declares a single `@theme` layer with semantic names. This generates utilities such as `bg-primary`, `text-ink` and `border-line-strong`.

- **Colors:**
  - `--color-canvas` `#F7F5F2` (page), `--color-surface` `#FFFFFF` (cards, sheets, inputs);
  - `--color-ink` `#1F1D1C`, `--color-muted` `#6A6461`;
  - `--color-primary` `#C93D62`, `--color-on-primary` `#FFFFFF`;
  - `--color-line` `#ECE8E4` (dividers only), `--color-line-strong` `#8C8682` (control borders);
  - `--color-butter` `#FFF0C2` (stock sticker);
  - `--color-success` `#2F7A55`, `--color-error` `#B42D45`.
- **Radii:** `--radius-input` 12 px, `--radius-photo` 24 px, `--radius-card` 28 px; buttons, chips and badges are fully round.
- **Shadow:** one soft `--shadow-float` `0 6px 24px rgb(31 29 28 / 0.08)` for anything that floats (cards, icon buttons, dialogs). No offset or hard shadows.
- **Font:** `--font-sans` Figtree. Titles 700 with −0.03 em tracking; body 400 at 16 px; prices 700.
- **Focus ring:** 2 px `ink` with a 3 px offset. A focused input also turns its border ink.
- **Alternative rejected:** a primitive layer under the semantic one. The architecture asks for a single layer, and there are only twelve colors.

### Contrast test reads the token file

`tokens.test.ts` parses `--color-*` values out of `tokens.css` and computes WCAG contrast for a declared list of `[foreground, background, minimum]` pairs. Changing a token can therefore never silently break AA.

A second test walks `src/` and fails on any hex color outside `tokens.css`.

### Self-hosted variable Figtree

`@fontsource-variable/figtree` is imported in `main.tsx`.

- **Why self-hosted:** no request to a third-party font host, and a stricter CSP later (`font-src 'self'`).

### IconButton and Chip

- **IconButton:** a 44 px round button holding one stroke icon. It requires an `aria-label`. It comes in a `floating` variant (surface with the soft shadow, for buttons over photos) and a `quiet` variant (canvas fill, for close buttons inside sheets).
- **Chip and ChipGroup:** ChipGroup renders `role="radiogroup"` with a label, and each Chip is `role="radio"` with `aria-checked`. Arrow keys move the selection, and only the checked chip is in the Tab order (roving tabindex). The checked chip is solid ink with white text; the others have a `line-strong` border. The checkout uses them for installments (1, 3, 6, 12).
- **Why chips instead of a select:** four large touch targets show every option at once, and this is the pattern the chosen design uses for selections.

### Modal and Backdrop are custom, not `<dialog>`

Both render through a portal into `document.body`:

- **Modal:** `role="dialog"`, `aria-modal` and `aria-labelledby` pointing at its title.
- **`useFocusTrap(ref, active)`:**
  - on open, moves focus to the first focusable element, or to the dialog itself;
  - wraps Tab and Shift+Tab inside the dialog;
  - on close, restores the previously focused element.
- **Escape:** calls `onClose`.
- **Inert background:** while open, every other child of `body` gets the `inert` attribute; it is removed on close.
- **Layout:** a bottom sheet with a safe-area bottom padding by default, and from `md` (768 px) a centered dialog with `max-w-[480px]`.
- **Animation:** under `motion-safe:` only.
- **Why not `<dialog>`:** jsdom does not implement `showModal`, so focus, inert and Escape could not be tested. A custom element also makes the bottom-sheet layout simpler.

### `useDelayedFlag(active, delayMs = 300)`

Returns `true` only after `active` has stayed true for `delayMs`. Spinner uses it (three bouncing dots, which stay still under reduced motion), and pages will reuse it (for example the 30 s polling notice). Tests use Jest fake timers.

### `formatCop` in `src/domain/money.ts`

`formatCop(cents)` uses `Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })` on `cents / 100`. It is pure, so the checkout and summary pages can reuse it.

Price uses it and renders three sizes, all at weight 700.

### Component API style

- **Plain function components:**
  - typed props extending the native element props where it fits (Button, Input);
  - `className` merged with a tiny local `cx` helper;
  - Tailwind utilities only.
- **Variants:** a typed prop mapped to class strings in an object.
- **What is left out:** cva and tailwind-merge, per the architecture.

### Lint boundary

An ESLint `no-restricted-imports` override on `apps/frontend/src/design-system/**` forbids:

- `react-redux` and `@reduxjs/toolkit`;
- imports matching `**/state/**`, `**/infrastructure/**`, `**/pages/**` and `**/app/**`.

`eslint-plugin-react-hooks` (recommended) applies to `apps/frontend/**/*.tsx?`, along with browser globals.

### Temporary preview

`src/app/App.tsx` renders `DesignSystemPreview`, which shows every component and state for visual review in the browser. It is excluded from coverage, and `frontend-product-page` replaces it with the router.

## Risks / Trade-offs

- **React Router and Redux arrive later.** The preview can't show real flows, but the components have no page-specific props to get wrong.
- **jsdom has no layout.** The responsive layout (bottom sheet versus dialog) is checked by class names in tests and by eye in the preview at 375 px and 1024 px.
- **`eslint-plugin-react-hooks` 7.1.1 might not accept ESLint 10 as a peer.** If it doesn't, the plugin is left out and the hooks rules are noted as a gap rather than installing a mismatched version.
