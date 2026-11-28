# Design

## Context

`apps/frontend` does not exist. `docs/architecture.md` already fixes:

- **Stack:** React 19.3.1, Vite 8.4.0, Tailwind 4.3.5, Jest 30 with jsdom, Testing Library and jest-axe.
- **Folder layout:** `src/design-system/{tokens,components,hooks}`, `src/domain`.
- **Rule:** `design-system` does not know Redux.
- **Visual direction "Mercado Fino":** the color values, Archivo, 4 px radius, 1 px borders, and a flat ink offset shadow only on the primary action.
- **UI quality rules:** focus ring, hover on pointer devices only, delayed spinner, bottom-sheet modal, fields of at least 16 px, `jest-axe`.

Its open item is "formal design system (tokens + components + states) and AA contrast check of every pair".

Measured contrast of the documented colors (WCAG relative luminance):

| Pair                         | Ratio  | Use        | Result                 |
| ---------------------------- | ------ | ---------- | ---------------------- |
| ink on background            | 18.8:1 | text       | pass                   |
| white on primary (guava)     | 7.18:1 | text       | pass                   |
| primary on background        | 7.18:1 | text/links | pass                   |
| mango on ink                 | 10.1:1 | text       | pass                   |
| secondary text on background | 6.98:1 | text       | pass                   |
| success on background        | 6.48:1 | text       | pass                   |
| error on background          | 8.93:1 | text       | pass                   |
| line on background           | 1.23:1 | borders    | fails 3:1 for controls |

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
  - `--color-background` `#FFFFFF`, `--color-ink` `#14110F`;
  - `--color-primary` `#A8231F`, `--color-on-primary` `#FFFFFF`, `--color-accent` `#F2B33D`;
  - `--color-muted` `#5F5853`;
  - `--color-line` `#EBE7E3` (dividers only), `--color-line-strong` `#8A817B` (control borders, 3.81:1);
  - `--color-success` `#1D6B45`, `--color-error` `#8F1C1C`.
- **Other tokens:** `--font-sans` (Archivo), `--radius-sm` 4 px, `--shadow-offset` `3px 3px 0 var(--color-ink)`.
- **Focus ring:** uses `ink`, which has the highest contrast on white.
- **`line-strong`:** a new token. The documented line color is kept for dividers, where 3:1 is not required.
- **Alternative rejected:** a primitive layer under the semantic one. The architecture asks for a single layer, and there are only eleven colors.

### Contrast test reads the token file

`tokens.test.ts` parses `--color-*` values out of `tokens.css` and computes WCAG contrast for a declared list of `[foreground, background, minimum]` pairs. Changing a token can therefore never silently break AA.

A second test walks `src/` and fails on any hex color outside `tokens.css`.

### Self-hosted variable Archivo

`@fontsource-variable/archivo` is imported in `main.tsx`, using its width-axis file if the package ships one, so `font-stretch: 125%` works for headings.

- **Why self-hosted:** no request to a third-party font host, and a stricter CSP later (`font-src 'self'`).
- **Fallback:** if the width axis is not shipped, headings use weight 700 at normal width, and the docs record the gap.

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

Returns `true` only after `active` has stayed true for `delayMs`. Spinner uses it, and pages will reuse it (for example the 30 s polling notice). Tests use Jest fake timers.

### `formatCop` in `src/domain/money.ts`

`formatCop(cents)` uses `Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })` on `cents / 100`. It is pure, so the checkout and summary pages can reuse it.

Price uses it and renders weight 300 for its `lg` size, as the architecture asks.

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
