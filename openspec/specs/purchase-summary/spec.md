# purchase-summary Specification

## Purpose

Defines step 3 of the purchase flow in the browser: what the customer sees before paying, how they accept the gateway's documents, and how the payment is sent without ever charging twice.

## Requirements

### Requirement: Summary shows what will be paid

The summary SHALL be a dialog on a backdrop over the product, showing the product name, price, base fee, delivery fee and total as returned by the API, the card brand and last four digits, the installments, and the recipient, phone and address. Money SHALL NOT be computed in the browser. Closing it SHALL navigate to the product.

#### Scenario: Amounts

- **WHEN** the summary opens for a product whose API total differs from the sum of its price and fees
- **THEN** the API's total is shown

#### Scenario: Accessible dialog

- **WHEN** the summary is open
- **THEN** focus is inside it, the page behind is inert, Escape returns to the product, and axe finds no violations

### Requirement: Both documents must be accepted

The summary SHALL get the acceptance documents each time it opens and SHALL show one unchecked checkbox per document, each with a link that opens in a new tab. Pay SHALL be disabled, with a visible reason, until both are checked.

#### Scenario: One accepted

- **WHEN** only one checkbox is checked
- **THEN** Pay is disabled and the reason is shown

#### Scenario: Both accepted

- **WHEN** both are checked
- **THEN** Pay is enabled

#### Scenario: Documents cannot be loaded

- **WHEN** the API answers 502 or cannot be reached
- **THEN** an alert with Retry is shown, Pay is disabled, and Retry loads the documents

### Requirement: Pay sends one purchase

Pay SHALL send `POST /transactions` once, with quantity 1, the saved details, the recipient equal to the customer, the card token, brand and last four digits, both acceptance tokens, the installments, and an `Idempotency-Key` UUID saved in the browser before sending. The card token SHALL NOT enter the store, dispatched actions, browser storage, the history state or the URL.

#### Scenario: Request

- **WHEN** the user accepts both documents and presses Pay
- **THEN** one request is sent with that body, and its key was already saved when it was sent

#### Scenario: Double press

- **WHEN** Pay is pressed twice quickly
- **THEN** one request is sent

#### Scenario: Token stays in memory

- **WHEN** the payment has been sent and answered
- **THEN** the serialized store, every dispatched action, localStorage, sessionStorage and the history state contain no card number, CVC, expiry, name on card or card token

### Requirement: The payment cannot be left half way

While the payment is being sent, the dialog SHALL announce that it is being processed, SHALL have no close control, and Escape and in-app navigation, including Back, SHALL have no effect.

#### Scenario: Escape and Back

- **WHEN** the user presses Escape or goes Back while the payment is being sent
- **THEN** the dialog stays, and the status page opens when the answer arrives

### Requirement: A recorded payment opens its status

When the API answers with a transaction, whatever its status, the app SHALL clear the attempt, save the transaction id and replace the summary with `/transactions/<id>`. The next payment SHALL use a new key.

#### Scenario: Recorded

- **WHEN** the API answers 201
- **THEN** the URL is `/transactions/<id>`, and Back does not return to the summary

#### Scenario: Paying again after a decline

- **WHEN** the customer tries again after a declined payment
- **THEN** the second request carries a different idempotency key

### Requirement: An unknown result is retried with the same key

When the request cannot complete, takes more than 20 seconds, or is answered with 429, 5xx, a 409 other than insufficient stock, or an unexpected body, the summary SHALL say the payment could not be confirmed and that paying again will not charge twice. The saved key SHALL be used again for that product until the API answers, including after a refresh or after visiting another product.

#### Scenario: Retry

- **WHEN** the first request fails on the network and the user presses Pay again
- **THEN** the second request carries the same key

#### Scenario: Retry after a refresh

- **WHEN** the user reloads after an unknown result, enters the card again and pays
- **THEN** the request carries the same key

#### Scenario: Timeout

- **WHEN** the API does not answer within 20 seconds
- **THEN** the summary says the payment could not be confirmed

### Requirement: Rejected purchases say what to do

When the API answers that there is no stock or the product does not exist, the summary SHALL clear the attempt and offer the way back instead of Pay. When it answers 400, the summary SHALL ask to check the details and offer to return to the form, keeping the key.

#### Scenario: Sold out

- **WHEN** the API answers 409 with code `InsufficientStock`
- **THEN** the summary says it just sold out, Pay is gone, and going back shows the product sold out

#### Scenario: Product removed

- **WHEN** the API answers 404
- **THEN** the summary says the product isn't available and links to the store

#### Scenario: Invalid details

- **WHEN** the API answers 400
- **THEN** the summary offers to edit the details, and the next payment carries the same key
