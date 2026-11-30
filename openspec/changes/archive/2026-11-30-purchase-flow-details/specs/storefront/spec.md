# Spec Delta

## MODIFIED Requirements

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

### Requirement: Layout is mobile first

On screens narrower than 1024 px, the product page SHALL show one column with the price and Pay with credit card in a bar fixed to the bottom of the screen, clear of the safe-area inset, and the page content SHALL not be hidden behind it. From 1024 px, the product page SHALL show the photo and the details in two columns, with the price and button in the details column. The store SHALL show one card per row on phones, two from 768 px and three from 1024 px.

#### Scenario: Phone layout

- **WHEN** the product page renders below 1024 px
- **THEN** the price and Pay with credit card are in a bar fixed to the bottom of the screen

#### Scenario: Wide layout

- **WHEN** the product page renders at 1024 px or wider
- **THEN** the photo and the details are side by side
