# catalog Specification

## Purpose

Lets the storefront show the products for sale with their available stock, and the fees for one product so the summary can be shown before paying.

## Requirements

### Requirement: List products with stock

The system SHALL return every product with its id, name, description, unit price in integer cents, available stock and image URL.

#### Scenario: Products exist

- **WHEN** products are listed
- **THEN** every stored product is returned with its current available stock

#### Scenario: No products

- **WHEN** products are listed and none are stored
- **THEN** an empty list is returned, not an error

### Requirement: Get one product with fees

The system SHALL return one product by id together with the base fee and the delivery fee, taken from configuration, and the total to pay for one unit, all in integer cents, so the client can show the summary without computing anything itself.

#### Scenario: Product found

- **WHEN** a product is requested by an existing id
- **THEN** the product is returned with its stock, the configured base fee and the configured delivery fee

#### Scenario: Total for one unit

- **WHEN** a product priced 100000 cents is requested with base fee 250000 and delivery fee 800000
- **THEN** its total is 1150000

#### Scenario: Product not found

- **WHEN** a product is requested by an id that does not exist
- **THEN** a product-not-found error is returned
