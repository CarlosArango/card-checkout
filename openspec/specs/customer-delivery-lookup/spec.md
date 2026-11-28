# customer-delivery-lookup Specification

## Purpose

Lets clients read the customer and the delivery recorded for a purchase by their ids, as separate API resources.

## Requirements

### Requirement: Get a customer by id

The system SHALL return a customer's id, email, full name and phone by id.

#### Scenario: Customer found

- **WHEN** a customer is requested by an existing id
- **THEN** the customer is returned

#### Scenario: Customer not found

- **WHEN** a customer is requested by an id that does not exist
- **THEN** a customer-not-found error is returned

### Requirement: Get a delivery by id

The system SHALL return a delivery's id, transaction id, customer id, recipient name, phone, address, city, region, postal code and status by id.

#### Scenario: Delivery found

- **WHEN** a delivery is requested by an existing id
- **THEN** the delivery is returned with its current status

#### Scenario: Delivery not found

- **WHEN** a delivery is requested by an id that does not exist
- **THEN** a delivery-not-found error is returned
