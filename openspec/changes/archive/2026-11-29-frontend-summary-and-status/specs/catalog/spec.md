# Spec Delta

## MODIFIED Requirements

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
