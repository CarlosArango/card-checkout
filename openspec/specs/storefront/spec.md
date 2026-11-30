# storefront Specification

## Purpose

Defines the store and product pages of the web app: how customers find a product, see its price, fees and stock, and start paying for it, including the loading, empty, error and sold-out states. These are steps 1 and 5 of the purchase flow.

## Requirements

### Requirement: Store lists the products

The store page at `/` SHALL show every product returned by the API as a card with its photo, name and price in pesos. Each card SHALL be a single link to the product's page at `/products/:id`, named by the product name.

#### Scenario: Products listed

- **WHEN** the API returns three products and the store page opens
- **THEN** three cards are shown, each linking to `/products/<id>` of its product

#### Scenario: No products

- **WHEN** the API returns an empty list
- **THEN** the page says there are no products yet, instead of an empty grid

### Requirement: Stock is shown as a sticker

Wherever a product is shown, its stock SHALL be shown as follows:

- 1 to 5 units left: the stock sticker "Only N left";
- no units left: a "Sold out" badge;
- more than 5 units: a neutral badge "N available".

#### Scenario: Low stock

- **WHEN** a product has 3 units left
- **THEN** the sticker reads "Only 3 left"

#### Scenario: Sold out

- **WHEN** a product has no units left
- **THEN** a "Sold out" badge is shown

#### Scenario: Plenty of stock

- **WHEN** a product has 12 units left
- **THEN** a neutral badge reads "12 available"

### Requirement: Product page shows the product and its fees

The product page at `/products/:id` SHALL show the product's photo, name as the page's main heading, description, price in pesos, stock label and the delivery fee returned by the API. It SHALL say that fees are shown before paying. The page SHALL NOT compute any fee or total itself.

#### Scenario: Product details

- **WHEN** the product page opens for a product priced 34 990 000 cents with a delivery fee of 800 000 cents
- **THEN** it shows the heading with the product name, the price "$ 349.900" and a delivery fee of "$ 8.000"

### Requirement: Pages show skeletons while loading

While products load, the store and product pages SHALL show skeletons with the dimensions of the content they replace, and no product text.

#### Scenario: Store loading

- **WHEN** the store page is waiting for the products
- **THEN** placeholder cards are shown and no product name is shown

#### Scenario: Product loading

- **WHEN** the product page is waiting for its product
- **THEN** a placeholder photo and text lines are shown

### Requirement: Load failures offer a retry

When products cannot be loaded because of a network failure, a timeout or a server error, the page SHALL show an error alert that says what failed and a Retry button. Retry SHALL request the data again.

#### Scenario: Network failure

- **WHEN** the products request fails because the API cannot be reached
- **THEN** an error alert and a Retry button are shown

#### Scenario: Retry succeeds

- **WHEN** the user presses Retry and the API now answers
- **THEN** the products are shown

### Requirement: Unknown products are reported

When the API answers that a product does not exist, or rejects its id as malformed, the product page SHALL say the product isn't available and link back to the store. It SHALL NOT offer a retry.

#### Scenario: Product not found

- **WHEN** the product page opens for an id the API answers with 404
- **THEN** the page says the product isn't available and links to `/`

### Requirement: Sold-out products cannot be bought

When a product has no units left, the product page SHALL show the Pay with credit card button disabled, with the visible reason "This product is sold out".

#### Scenario: Sold-out product

- **WHEN** the product page opens for a product with no stock
- **THEN** the Pay with credit card button is disabled and described by "This product is sold out"

### Requirement: Pay with card opens the checkout over the product

The product page SHALL have a Pay with credit card button. Pressing it SHALL navigate to `/products/:id/checkout` and open the checkout as a modal dialog over the product page, titled "Card and delivery". Closing the dialog SHALL navigate back to `/products/:id` and return focus to the Pay with credit card button. Opening `/products/:id/checkout` directly SHALL show the product with the dialog open, unless the product is sold out: then the URL SHALL be replaced with `/products/:id`.

#### Scenario: Open the checkout

- **WHEN** the user presses Pay with credit card on a product with stock
- **THEN** the URL becomes `/products/<id>/checkout` and the "Card and delivery" dialog is open over the product

#### Scenario: Close the checkout

- **WHEN** the user closes the dialog
- **THEN** the URL is `/products/<id>` again and the Pay with credit card button has focus

#### Scenario: Checkout of a sold-out product

- **WHEN** `/products/<id>/checkout` is opened for a product with no stock
- **THEN** the URL becomes `/products/<id>` and no dialog is shown

### Requirement: Stock is fresh whenever the product page opens

The product page SHALL request its product from the API every time it opens, even when a cached copy exists, so the stock after a purchase (step 5) is current.

#### Scenario: Back to the product

- **WHEN** the user leaves the product page and opens it again
- **THEN** the product is requested again and the newly returned stock is shown

### Requirement: Layout is mobile first

On screens narrower than 1024 px, the product page SHALL show one column with the price and Pay with credit card in a bar fixed to the bottom of the screen, clear of the safe-area inset, and the page content SHALL not be hidden behind it. From 1024 px, the product page SHALL show the photo and the details in two columns, with the price and button in the details column. The store SHALL show one card per row on phones, two from 768 px and three from 1024 px.

#### Scenario: Phone layout

- **WHEN** the product page renders below 1024 px
- **THEN** the price and Pay with credit card are in a bar fixed to the bottom of the screen

#### Scenario: Wide layout

- **WHEN** the product page renders at 1024 px or wider
- **THEN** the photo and the details are side by side

### Requirement: Unknown routes show a not-found page

Any route the app doesn't know SHALL show a page that says it was not found and links back to the store.

#### Scenario: Unknown route

- **WHEN** the user opens `/does-not-exist`
- **THEN** a not-found message and a link to `/` are shown

### Requirement: Pages pass automated accessibility checks

The store, product, not-found and checkout pages SHALL each have a test that runs `jest-axe` on their loaded state and finds no violations.

#### Scenario: Axe on the product page

- **WHEN** the axe check runs on a loaded product page
- **THEN** it reports no violations
