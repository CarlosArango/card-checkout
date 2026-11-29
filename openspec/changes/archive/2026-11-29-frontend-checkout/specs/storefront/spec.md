# Spec Delta

## MODIFIED Requirements

### Requirement: Pay with card opens the checkout over the product

The product page SHALL have a Pay with card button. Pressing it SHALL navigate to `/products/:id/checkout` and open the checkout as a modal dialog over the product page, titled "Card and delivery". Closing the dialog SHALL navigate back to `/products/:id` and return focus to the Pay with card button. Opening `/products/:id/checkout` directly SHALL show the product with the dialog open, unless the product is sold out: then the URL SHALL be replaced with `/products/:id`.

#### Scenario: Open the checkout

- **WHEN** the user presses Pay with card on a product with stock
- **THEN** the URL becomes `/products/<id>/checkout` and the "Card and delivery" dialog is open over the product

#### Scenario: Close the checkout

- **WHEN** the user closes the dialog
- **THEN** the URL is `/products/<id>` again and the Pay with card button has focus

#### Scenario: Checkout of a sold-out product

- **WHEN** `/products/<id>/checkout` is opened for a product with no stock
- **THEN** the URL becomes `/products/<id>` and no dialog is shown
