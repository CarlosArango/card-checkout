# Spec Delta

## MODIFIED Requirements

### Requirement: The summary needs a tokenized card

Opening the summary without a card token for that product and saved details SHALL replace the URL with `/products/:id/checkout`. When details were already submitted for that product, the form SHALL say the card must be entered again for security, unless a payment for that product could not be confirmed, which has its own message.

#### Scenario: Refresh on the summary

- **WHEN** the user reloads the page at the summary
- **THEN** the form opens with the delivery details filled in and a message asking for the card again

#### Scenario: Summary opened directly

- **WHEN** the summary URL is opened with nothing saved
- **THEN** the empty form opens without that message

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

## ADDED Requirements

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
