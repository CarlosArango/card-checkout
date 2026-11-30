# Spec Delta

## ADDED Requirements

### Requirement: Form guides the customer

The form SHALL say that it is step 1 of 2 and that the total is shown before paying, and its card section SHALL say that the card number and CVC never reach our servers. The card number, CVC, phone, address, postal code and installments SHALL have a hint or an example. The CVC hint SHALL say how many digits the detected brand has and where they are. Hints SHALL be tied to their fields for assistive technology.

#### Scenario: Guidance shown

- **WHEN** the checkout opens
- **THEN** the step, the total note and the card note are shown, and the named fields have a hint or an example

#### Scenario: CVC hint follows the brand

- **WHEN** the user types a card number starting with 34, and then one starting with 4
- **THEN** the CVC hint names the 4 digits on the front, and then the 3 digits on the back

### Requirement: The checkout form closes only on purpose

The "Card and delivery" dialog SHALL close with its close button and with Escape, and SHALL NOT close when the user presses outside it.

#### Scenario: Press outside

- **WHEN** the user has typed a card and presses outside the dialog
- **THEN** the dialog stays open with the card

#### Scenario: Close button and Escape

- **WHEN** the user presses the close button or Escape
- **THEN** the dialog closes

## MODIFIED Requirements

### Requirement: Form collects the card and the delivery

The "Card and delivery" dialog SHALL show one form with a card section (number, expiry, CVC, name on card, installments), a contact section (email, full name, phone) and a delivery section (address, city, postal code, region), and a "Continue" button. Every text field SHALL have a label and an autocomplete value, and numeric fields SHALL open the numeric keyboard. Installments SHALL default to 1.

#### Scenario: Fields shown

- **WHEN** the checkout opens for a product with stock
- **THEN** every field is shown with its label, installments is 1, and axe finds no violations

#### Scenario: Sections

- **WHEN** the checkout opens
- **THEN** the form has three groups named "Card", "Contact" and "Delivery", each with its own fields

### Requirement: Errors appear on blur and clear while typing

A field that is not blank SHALL be validated when it loses focus and, once it has shown an error, on every change. Submitting SHALL validate every field and, when any is invalid, SHALL move focus to the first invalid one without tokenizing. The form SHALL then show next to Continue how many fields need to be fixed, announce it to assistive technology, and keep the number up to date until none is left. A blank field SHALL be reported as missing, and any other invalid value as wrong.

#### Scenario: Not before blur

- **WHEN** the user is typing in the email field for the first time
- **THEN** no error is shown until the field loses focus

#### Scenario: Correcting an error

- **WHEN** a field shows an error and the user makes it valid
- **THEN** the error disappears before the field loses focus

#### Scenario: Invalid submit

- **WHEN** the user presses Continue on an empty form
- **THEN** focus moves to the card number and no tokenization happens

#### Scenario: Leaving a blank field

- **WHEN** a field that has shown no error loses focus while it is blank
- **THEN** no error is shown

#### Scenario: Fields left to fix

- **WHEN** the user presses Continue with two invalid fields and then corrects one of them
- **THEN** the form says that 2 fields need to be fixed, and then 1

#### Scenario: Blank and wrong

- **WHEN** the user presses Continue with a blank postal code, and later with "1101"
- **THEN** the first message asks for the postal code and the second says that it has 6 digits
