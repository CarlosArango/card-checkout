# Spec Delta

## ADDED Requirements

### Requirement: Test data fills the form in one click

In the `sandbox` and `fake` modes, the form SHALL show a "Fill with test data" button that fills every card and delivery field with valid test data, replacing what they hold. It SHALL NOT submit the form or change the installments. The delivery values SHALL be saved as if the user had typed them, and the card values SHALL stay in the form only.

#### Scenario: One click

- **WHEN** the user presses "Fill with test data"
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

#### Scenario: Both modes

- **WHEN** the form opens in a `sandbox` build, and in a `fake` build
- **THEN** the button is shown in both

#### Scenario: Unknown mode

- **WHEN** the form opens in a build whose mode is neither `sandbox` nor `fake`
- **THEN** there is no such button
