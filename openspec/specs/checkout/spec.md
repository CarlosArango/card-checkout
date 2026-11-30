# checkout Specification

## Purpose

Defines step 2 of the purchase flow in the browser: the card and delivery form, how it validates, how the customer reaches the summary, and which details survive a page refresh.

## Requirements

### Requirement: Form collects the card and the delivery

The "Card and delivery" dialog SHALL show one form with a card section (number, expiry, CVC, name on card, installments), a contact section (email, full name, phone) and a delivery section (address, city, postal code, region), and a "Continue" button. Every text field SHALL have a label and an autocomplete value, and numeric fields SHALL open the numeric keyboard. Installments SHALL default to 1.

#### Scenario: Fields shown

- **WHEN** the checkout opens for a product with stock
- **THEN** every field is shown with its label, installments is 1, and axe finds no violations

#### Scenario: Sections

- **WHEN** the checkout opens
- **THEN** the form has three groups named "Card", "Contact" and "Delivery", each with its own fields

### Requirement: Card brand is detected while typing

The card number field SHALL show the mark of the brand detected from the digits typed so far.

#### Scenario: Visa

- **WHEN** the user types a number starting with 4
- **THEN** the mark named "Visa" is shown

#### Scenario: Mastercard ranges

- **WHEN** the number starts with 51 to 55, or with 2221 to 2720
- **THEN** the mark named "Mastercard" is shown

#### Scenario: Other brands

- **WHEN** the number starts with 34 or 37, with 300 to 305, 36, 38 or 39, or with anything else
- **THEN** the mark named "American Express", "Diners Club" or "Card" is shown, respectively

### Requirement: Card number and expiry are formatted

The form SHALL group the card number's digits with spaces and show the expiry as MM/YY while the user types, and SHALL ignore non-digits.

#### Scenario: Typing a card

- **WHEN** the user types 4242424242424242 and 1230
- **THEN** the fields show "4242 4242 4242 4242" and "12/30"

#### Scenario: Pasting a card

- **WHEN** the user pastes "4242-4242-4242-4242"
- **THEN** the field shows "4242 4242 4242 4242"

### Requirement: Card fields are validated

The form SHALL accept a card number of 13 to 19 digits that passes the Luhn check, an expiry month that has not ended, a CVC of 4 digits for American Express and 3 for every other brand, and a non-empty name on card of up to 120 characters.

#### Scenario: Luhn failure

- **WHEN** the card number is 4242 4242 4242 4241
- **THEN** it is rejected with a message

#### Scenario: Expiry

- **WHEN** the expiry is the current month, the previous month, or 13/30
- **THEN** the current month is accepted and the other two are rejected

#### Scenario: CVC length

- **WHEN** the CVC has 3 digits
- **THEN** it is accepted for Visa and rejected for American Express

### Requirement: Delivery fields match the API's rules

The form SHALL trim text and SHALL accept only details that `POST /transactions` accepts: a valid email of up to 254 characters, a full name of 1 to 120, a phone of 7 to 15 digits with an optional leading +, an address, city and region of 1 to 200 characters each, and a postal code of 6 digits. Spaces, hyphens and parentheses in the phone SHALL be removed.

#### Scenario: Phone with separators

- **WHEN** the phone is "(300) 123-4567"
- **THEN** it is accepted and kept as "3001234567"

#### Scenario: Postal code

- **WHEN** the postal code is "1101"
- **THEN** it is rejected with a message

#### Scenario: Blank text

- **WHEN** the city holds only spaces
- **THEN** it is rejected with a message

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

### Requirement: A valid form tokenizes once and opens the summary

Submitting a valid form SHALL tokenize the card once and then navigate to `/products/:id/checkout/summary`. While tokenizing, Continue SHALL be in its loading state and further submits SHALL be ignored. Closing the dialog SHALL cancel the tokenization.

#### Scenario: Continue

- **WHEN** the user submits a valid form
- **THEN** the card is tokenized and the URL is `/products/<id>/checkout/summary`

#### Scenario: Double submit

- **WHEN** the user presses Continue and Enter while the card is being tokenized
- **THEN** the card is tokenized only once

#### Scenario: Closed while tokenizing

- **WHEN** the user closes the dialog before tokenization answers
- **THEN** the URL stays at the product and no summary opens

### Requirement: Tokenization failures keep the form

When tokenization fails, the form SHALL show an error alert and keep everything the user typed so they can submit again. The alert SHALL ask to check the card details when the card was rejected, to check the connection on a network failure or timeout, and to try again in a moment otherwise.

#### Scenario: Card rejected

- **WHEN** the gateway rejects the card
- **THEN** an alert asks to check the card details and the fields keep their values

#### Scenario: Network failure

- **WHEN** the gateway cannot be reached
- **THEN** an alert asks to check the connection, and pressing Continue tries again

### Requirement: Details survive a refresh

The form SHALL save the delivery fields and installments in the browser when a field loses focus or installments change, and SHALL fill them in when it opens again. Submitting SHALL save every field trimmed and normalized, with the product id, card brand and last four digits.

#### Scenario: Refresh while filling in

- **WHEN** the user fills in the email and city, leaves the fields and reloads the page
- **THEN** the dialog opens with both values and empty card fields

#### Scenario: Submit with Enter

- **WHEN** the user types " 110111 " as the postal code, with the phone "(300) 123-4567" already filled in, and presses Enter in that field
- **THEN** the summary opens and the saved details hold "110111" and "3001234567"

#### Scenario: Another product

- **WHEN** details were saved for one product and the user opens the checkout of another
- **THEN** the delivery fields are filled in and the saved card brand and last four digits are discarded

### Requirement: Saved details are validated when read

The app SHALL discard saved state that are not valid JSON, have an unknown version or have an unexpected shape, SHALL remove entries saved under an older version, and SHALL keep working when browser storage cannot be read or written.

#### Scenario: Corrupt data

- **WHEN** the saved entry is not valid JSON or a field has the wrong type
- **THEN** the form opens empty

#### Scenario: Storage unavailable

- **WHEN** reading or writing browser storage throws
- **THEN** the form still works

#### Scenario: Older version

- **WHEN** the app starts with an entry saved under the previous version
- **THEN** the form opens empty and that entry is gone from browser storage

#### Scenario: Invalid payment attempt

- **WHEN** the saved idempotency key or transaction id is not a UUID
- **THEN** the form opens empty

### Requirement: Card data stays out of the store and storage

The card number, CVC, expiry, name on card and card token SHALL NOT enter the Redux store, dispatched actions, browser storage or the browser history state. The token SHALL be held only in memory, for the product it was created for, and discarded when the user leaves the checkout or returns to the form.

#### Scenario: After a valid submit

- **WHEN** a valid form has been submitted and the summary is open
- **THEN** the serialized store, every dispatched action, localStorage, sessionStorage and the history state contain none of those values

#### Scenario: Back to the form

- **WHEN** the user goes back from the summary to the form
- **THEN** the card fields are empty and going forward returns to the form

### Requirement: The summary needs a tokenized card

Opening the summary without a card token for that product and saved details SHALL replace the URL with `/products/:id/checkout`. When details were already submitted for that product, the form SHALL say the card must be entered again for security, unless a payment for that product could not be confirmed, which has its own message.

#### Scenario: Refresh on the summary

- **WHEN** the user reloads the page at the summary
- **THEN** the form opens with the delivery details filled in and a message asking for the card again

#### Scenario: Summary opened directly

- **WHEN** the summary URL is opened with nothing saved
- **THEN** the empty form opens without that message

### Requirement: The form says when a payment could not be confirmed

When a payment attempt for that product was saved and the API neither recorded nor refused it, the form SHALL say that the last payment could not be confirmed, that the card must be entered again to check it, and that it will not be charged twice. This message SHALL replace the one asking for the card again.

#### Scenario: Refresh while paying

- **WHEN** the user reloads the page after pressing Pay and before it is answered
- **THEN** the form opens with the delivery details and that message

#### Scenario: Invalid details

- **WHEN** the API answers 400 and the user returns to the form
- **THEN** that message is shown, because an earlier request with that key may have been recorded

#### Scenario: Another product

- **WHEN** an unconfirmed attempt belongs to another product
- **THEN** the form does not show that message and the attempt is kept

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
