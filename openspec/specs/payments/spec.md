# payments Specification

## Purpose

Defines how a purchase is created and charged in a single step: how the total is computed, how stock is reserved, how repeated requests are made safe, and how each gateway outcome is recorded.

## Requirements

### Requirement: Total is computed by the backend

The system SHALL compute the amount as unit price times quantity, and the total as amount plus the configured base fee plus the configured delivery fee, all in integer cents (COP), and SHALL store amount, both fees and total on the transaction.

#### Scenario: Total for one unit

- **WHEN** a purchase of 1 unit of a product priced 100000 cents is created with base fee 250000 and delivery fee 800000
- **THEN** the transaction stores amount 100000, base fee 250000, delivery fee 800000 and total 1150000

### Requirement: Purchase is recorded as pending with stock reserved

Before charging, the system SHALL record, as one atomic unit, the customer (created or updated by email), a pending delivery, a pending transaction with a unique reference, and a stock reservation for the requested quantity.

#### Scenario: Enough stock

- **WHEN** a purchase is created for a product whose stock is at least the requested quantity
- **THEN** a pending transaction with a unique reference exists, a pending delivery is linked to it, and the product's available stock is reduced by the quantity

#### Scenario: Not enough stock

- **WHEN** a purchase is created for a product whose stock is below the requested quantity
- **THEN** an insufficient-stock error is returned, the gateway is not called, and nothing is recorded

#### Scenario: Unknown product

- **WHEN** a purchase is created for a product id that does not exist
- **THEN** a product-not-found error is returned and the gateway is not called

#### Scenario: Returning customer

- **WHEN** a purchase is created with the email of an existing customer
- **THEN** that customer's name and phone are updated and the transaction is linked to the same customer

### Requirement: Payment request is idempotent

The system SHALL accept an idempotency key with each purchase and SHALL return the existing transaction, without recording or charging anything again, when a purchase with the same key already exists, including when the request fails for lack of stock because that purchase took the last unit.

#### Scenario: Repeated request

- **WHEN** a purchase is created with an idempotency key that an existing transaction already has
- **THEN** that existing transaction is returned in its current state and the gateway is not called again

#### Scenario: Concurrent duplicate

- **WHEN** two purchases with the same idempotency key race and the second one fails to record because the key is already taken
- **THEN** the second request returns the transaction recorded by the first one

#### Scenario: Retry overlapping the purchase of the last unit

- **WHEN** a purchase finds no transaction for its key, and recording it fails with insufficient stock because a purchase with the same key took the last unit meanwhile
- **THEN** that transaction is returned and the gateway is not called again

#### Scenario: Out of stock with a new key

- **WHEN** recording a purchase fails with insufficient stock and no transaction has its key
- **THEN** an insufficient-stock error is returned

### Requirement: Charge is sent after recording

After the pending purchase is recorded, the system SHALL charge the gateway once with:

- the transaction's reference, total and customer email;
- the card token and installments;
- the terms acceptance token and the personal-data authorization token.

#### Scenario: Charge request contents

- **WHEN** a pending purchase has been recorded
- **THEN** the gateway receives exactly one charge with that transaction's reference and total in cents

#### Scenario: Both acceptance tokens forwarded

- **WHEN** a purchase is created with a terms acceptance token and a personal-data authorization token
- **THEN** the charge carries both tokens unchanged

### Requirement: Gateway outcome is recorded

The system SHALL record the gateway's answer on the transaction and SHALL return the transaction in its resulting state: approved, declined or error become final; pending stays pending with the gateway's transaction id stored for later sync. A charge the gateway rejects SHALL become error. A charge whose result is unclear SHALL leave the transaction pending, because the gateway may have charged.

#### Scenario: Approved at charge

- **WHEN** the gateway answers the charge with approved
- **THEN** the transaction is approved and the effects of an approved transaction apply

#### Scenario: Declined at charge

- **WHEN** the gateway answers the charge with declined
- **THEN** the transaction is declined and the effects of a declined transaction apply

#### Scenario: Pending at charge

- **WHEN** the gateway answers the charge with pending
- **THEN** the transaction stays pending, stores the gateway transaction id, and stock stays reserved

#### Scenario: Charge rejected

- **WHEN** the gateway rejects the charge
- **THEN** the transaction becomes error, the effects of an error transaction apply, and the transaction is returned rather than a gateway error

#### Scenario: Gateway failure at charge

- **WHEN** the gateway cannot be reached, times out, or gives an answer that does not say whether it charged
- **THEN** the transaction is returned as pending without a gateway transaction id, its stock stays reserved and its delivery stays pending

#### Scenario: Retry after an unclear charge

- **WHEN** the same purchase is sent again with the same idempotency key after an unclear charge
- **THEN** the existing transaction is returned and the gateway is not charged again

### Requirement: Card details are limited to display data

The system SHALL store only the card brand and last four digits, and SHALL never store the card token.

#### Scenario: Stored card data

- **WHEN** a purchase is recorded with a card token, brand and last four digits
- **THEN** the transaction keeps the brand and last four digits, and no stored record contains the card token
