# Spec Delta

## ADDED Requirements

### Requirement: Development fills the form in one click

In the development server, the form SHALL show a "Fill with test data" button that fills every card and delivery field with valid test data, replacing what they hold. It SHALL NOT submit the form or change the installments. The delivery values SHALL be saved as if the user had typed them, and the card values SHALL stay in the form only. Production builds SHALL NOT contain the button or its test data.

#### Scenario: One click

- **WHEN** the user presses "Fill with test data" in development
- **THEN** every card and delivery field holds a valid value, no tokenization happens, and pressing Continue opens the summary

#### Scenario: Expiry in the future

- **WHEN** the test data is made on any date
- **THEN** its expiry is valid on that date

#### Scenario: Errors clear

- **WHEN** fields show errors and the user presses the button
- **THEN** no error is shown

#### Scenario: What is saved

- **WHEN** the user presses the button
- **THEN** the saved details hold the delivery values, and neither the store nor browser storage holds the card number, CVC, expiry or name on card

#### Scenario: Not in production

- **WHEN** the form opens outside the development server
- **THEN** there is no such button
