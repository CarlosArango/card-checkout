# design-system Specification

## Purpose

Defines the frontend's design system: one layer of semantic tokens, the contrast every color pair must meet, the interaction states shared by every control, and the behavior and accessibility of each base component. The pages build on these components, so they get the same look and the same accessibility guarantees.

## Requirements

### Requirement: Tokens are the only source of visual values

The design system SHALL define colors, font, radius, border width and shadows once, as semantic tokens in `src/design-system/tokens/tokens.css`. Components SHALL style themselves only through those tokens. No hex color SHALL appear in frontend source outside the tokens file.

#### Scenario: Raw color in a component

- **WHEN** a component's source contains a hex color
- **THEN** the token check test fails and names the file

### Requirement: Color pairs meet WCAG AA

Every token pair the components use SHALL meet WCAG 2.1 AA:

- at least 4.5:1 for text on its background;
- at least 3:1 for form-control borders and the focus ring against their background.

A test SHALL compute each ratio from the token values.

#### Scenario: Secondary text

- **WHEN** the contrast of the secondary text color on the background is computed
- **THEN** it is at least 4.5:1

#### Scenario: Input border

- **WHEN** the contrast of the input border color on the background is computed
- **THEN** it is at least 3:1

### Requirement: Controls share interaction states

Every interactive control SHALL:

- show a visible 2 px focus ring on `focus-visible`;
- apply hover styles only on devices that can hover;
- scale to 0.98 while pressed, unless the user prefers reduced motion;
- look disabled, and give the reason as visible text whenever a reason is passed.

#### Scenario: Keyboard focus

- **WHEN** a control receives focus from the keyboard
- **THEN** a 2 px focus ring is visible

#### Scenario: Disabled with a reason

- **WHEN** a button is rendered disabled with a reason
- **THEN** the reason is visible and linked to the button with `aria-describedby`

### Requirement: Buttons prevent double submits

Button SHALL be fully round, with a primary variant (strawberry fill) and a secondary variant (ink outline). While loading, a button SHALL set `aria-busy`, ignore clicks and keep its width.

#### Scenario: Click while loading

- **WHEN** a loading button is clicked
- **THEN** its click handler is not called

### Requirement: Fields are labelled and explain their errors

Field SHALL render a `<label>` tied to its input, plus an optional hint. When an error message is passed, it SHALL:

- set `aria-invalid` on the input;
- link the error and the hint to the input with `aria-describedby`;
- show the error text.

Input text SHALL be at least 16 px, so iOS does not zoom.

#### Scenario: Field with an error

- **WHEN** a field is rendered with the error "Enter a valid email"
- **THEN** the input has `aria-invalid="true"` and an accessible description containing "Enter a valid email"

### Requirement: Modal is an accessible dialog

Modal SHALL:

- render as `role="dialog"` with `aria-modal="true"`, labelled by its title;
- move focus into the dialog when it opens, and keep Tab and Shift+Tab inside it;
- close on Escape;
- make the rest of the page `inert` while open;
- return focus to the element that opened it when it closes.

It SHALL be a bottom sheet below 768 px and a dialog of about 480 px from 768 px. Its open animation SHALL be skipped when the user prefers reduced motion.

#### Scenario: Escape closes

- **WHEN** the modal is open and the user presses Escape
- **THEN** its close handler is called

#### Scenario: Focus stays inside

- **WHEN** focus is on the modal's last focusable element and the user presses Tab
- **THEN** focus moves to its first focusable element

#### Scenario: Focus returns

- **WHEN** a modal opened from a button closes
- **THEN** that button has focus again

### Requirement: Backdrop covers the page

Backdrop SHALL cover the whole viewport (`100dvh`), respecting the safe-area insets, and SHALL make the content behind it `inert`.

#### Scenario: Content behind

- **WHEN** a backdrop is shown over the page
- **THEN** the page content behind it is inert

### Requirement: Loading states avoid flashes

The loading components SHALL avoid flashes and SHALL stay quiet for assistive technology until they matter:

- **Skeleton:** renders a placeholder of the dimensions it is given and is hidden from assistive technology.
- **Spinner:** appears only after its delay (300 ms by default), using `useDelayedFlag`, and is announced as a status with an accessible label.

#### Scenario: Fast load

- **WHEN** a spinner is mounted and unmounted within 300 ms
- **THEN** it never renders

#### Scenario: Slow load

- **WHEN** a spinner stays mounted past 300 ms
- **THEN** it renders with `role="status"`

### Requirement: Alerts announce themselves

Alert SHALL support `info`, `success` and `error` tones:

- an `error` alert renders with `role="alert"`;
- the other tones render with `role="status"`.

#### Scenario: Error alert

- **WHEN** an error alert is rendered
- **THEN** it has `role="alert"`

### Requirement: Prices show Colombian pesos from integer cents

Price SHALL take an integer amount in cents and show it in Colombian pesos, without decimals, using the `es-CO` format. The formatting SHALL live in the pure function `formatCop`.

#### Scenario: Formatting

- **WHEN** `formatCop(1150000)` is called
- **THEN** it returns the `es-CO` currency text for 11 500 pesos, such as `$ 11.500`

### Requirement: Card brands have accessible marks

CardBrandLogo SHALL render a mark for VISA, MASTERCARD, AMEX, DINERS and OTHER. Each mark SHALL have an accessible name with the brand's name, and SHALL be drawn in code without third-party image assets.

#### Scenario: Brand name

- **WHEN** CardBrandLogo is rendered for MASTERCARD
- **THEN** it has the accessible name "Mastercard"

### Requirement: Badges

Badge SHALL render short labels as round pills. Its `stock` variant SHALL be the signature sticker: butter background, ink text, a small decorative heart hidden from assistive technology, and tilted −4°.

#### Scenario: Stock badge

- **WHEN** a stock badge is rendered with "Only 3 left"
- **THEN** the text "Only 3 left" is shown and the heart is `aria-hidden`

### Requirement: Icon buttons are labelled

IconButton SHALL be a round button at least 44 px square that holds one icon. It SHALL require an accessible label, and its icon SHALL be hidden from assistive technology.

#### Scenario: Close button

- **WHEN** an IconButton is rendered with the label "Close"
- **THEN** it is a button with the accessible name "Close"

### Requirement: Chip groups are single-choice radio groups

ChipGroup SHALL render `role="radiogroup"` with an accessible label, and each Chip SHALL be `role="radio"` with `aria-checked`. Only the checked chip SHALL be reachable with Tab. Arrow keys SHALL move the selection to the next or previous chip, wrapping at the ends. Clicking a chip SHALL select it.

#### Scenario: Arrow key

- **WHEN** chip "1" is checked and the user presses the right arrow key
- **THEN** chip "3" becomes checked and focused

#### Scenario: Click

- **WHEN** the user clicks chip "6"
- **THEN** the group reports "6" as its value

### Requirement: Components pass automated accessibility checks

Every component SHALL have a test that runs `jest-axe` on its main states and finds no violations.

#### Scenario: Axe check

- **WHEN** the axe check runs on a rendered component
- **THEN** it reports no violations

### Requirement: Design system stays independent of app state

Files under `src/design-system/` SHALL NOT import Redux, React Redux, the store, `src/state`, `src/infrastructure` or `src/pages`. Lint SHALL enforce this.

#### Scenario: Forbidden import

- **WHEN** a design-system file imports `react-redux`
- **THEN** lint fails

### Requirement: Product images fall back to a placeholder

ProductImage SHALL show a product photo at a fixed aspect ratio with the photo radius, with explicit `width` and `height`, and with the product name as its alternative text. The main image of a page SHALL load with high fetch priority and the others lazily.

When the photo cannot be loaded, ProductImage SHALL show a placeholder tile in the canvas color with a decorative line icon, keeping the same size and the same accessible name.

#### Scenario: Photo loads

- **WHEN** ProductImage is rendered for "Canvas weekender bag" with a photo URL
- **THEN** an image with the alternative text "Canvas weekender bag" is shown

#### Scenario: Photo missing

- **WHEN** the photo fails to load
- **THEN** a placeholder with the accessible name "Canvas weekender bag" replaces it, and its icon is hidden from assistive technology

#### Scenario: Lazy images below the fold

- **WHEN** ProductImage is rendered without priority
- **THEN** the image loads lazily; with priority, it has `fetchpriority="high"` and no lazy loading

### Requirement: Checkbox has a label and a full-size target

Checkbox SHALL be a native checkbox with a visible label that may contain links, a target at least 44 px high, and a visible focus ring. Pressing a link in the label SHALL NOT change the checkbox.

#### Scenario: Toggle

- **WHEN** the user presses the label, or presses Space with the checkbox focused
- **THEN** the checkbox toggles and reports its new value

#### Scenario: Link in the label

- **WHEN** the user presses a link inside the label
- **THEN** the checkbox keeps its value
