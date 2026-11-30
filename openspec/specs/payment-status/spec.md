# payment-status Specification

## Purpose

Defines steps 4 and 5 of the purchase flow in the browser: following a transaction to its final status, showing the result, and returning to the product with its updated stock.

## Requirements

### Requirement: Status page follows the transaction

`/transactions/:id` SHALL show the transaction's status, reference, amounts, total, and card brand and last four digits, as returned by the API. While it is pending it SHALL ask again every 2 seconds, and every 5 seconds after the first 30, and SHALL stop once the status is final. Status changes SHALL be announced to assistive technology.

#### Scenario: Pending then approved

- **WHEN** the API answers pending and then approved
- **THEN** the page says the payment is being processed, then that it was approved, and makes no more requests

#### Scenario: Refresh while pending

- **WHEN** the page is reloaded while the transaction is pending
- **THEN** it keeps following the same transaction

#### Scenario: Still pending after 30 seconds

- **WHEN** the transaction is still pending after 30 seconds
- **THEN** a message says it is taking longer than usual, with a link to the product, and the page keeps asking every 5 seconds

### Requirement: Failures while following don't lose the status

A failed request while following SHALL keep the last answer and keep asking. If the first request fails, the page SHALL show an error with Retry. An unknown or malformed id SHALL show a not-found message with a link to the store, and no more requests.

#### Scenario: One failed request

- **WHEN** a request fails after a pending answer and the next one answers approved
- **THEN** the page shows pending and then approved, with no error

#### Scenario: First load fails

- **WHEN** the first request fails on the network and the user presses Retry
- **THEN** the transaction is shown

#### Scenario: Unknown transaction

- **WHEN** the API answers 404 or 400
- **THEN** the page says the payment wasn't found and links to the store

### Requirement: Each final status says what happened

An approved transaction SHALL say it was approved and that the delivery is on its way to being prepared. A declined one SHALL say the card was declined. An error SHALL say the payment could not be completed, without stating that nothing was charged. Every final status SHALL offer to go back to the product. Declined and error SHALL also offer to try again, which opens that product's checkout with the delivery details filled in.

#### Scenario: Approved

- **WHEN** the transaction is approved
- **THEN** the page says so and offers only the product, and axe finds no violations

#### Scenario: Declined or error

- **WHEN** the transaction is declined or error
- **THEN** the page says so, and Try again opens `/products/<id>/checkout` with the delivery details filled in

### Requirement: An approved purchase clears the saved details

When the transaction created by this browser's last payment is seen approved, the app SHALL clear the saved contact, delivery, installments, card summary and transaction id. Any other transaction SHALL NOT change them.

#### Scenario: Own purchase

- **WHEN** the last payment's transaction is approved
- **THEN** browser storage no longer holds the email, phone or address

#### Scenario: Older purchase reopened

- **WHEN** an approved transaction other than the last payment's is opened
- **THEN** the saved details are kept

### Requirement: The product shows its updated stock

After a payment is recorded, and again once its status is final, the app SHALL drop the cached products, so the product and store pages show the stock the API returns then, without showing the previous one first.

#### Scenario: Approved

- **WHEN** the product had 6 units, the payment is approved, the API now returns 5, and the customer goes back to the product
- **THEN** the product shows "Only 5 left" and never shows it without that label

#### Scenario: Declined

- **WHEN** the payment of the last unit is declined and the customer goes back to the product
- **THEN** the product can be bought again

### Requirement: The customer returns to the product after the result

When the customer reaches the status page by paying and the status is final, the page SHALL say that it will return to the product, and SHALL do it 10 seconds later, replacing the history entry. A "Stay on this page" button SHALL cancel it. The page SHALL NOT redirect otherwise.

#### Scenario: Final result

- **WHEN** the customer has just paid and the transaction is approved, declined or error
- **THEN** the page stays for 10 seconds and then shows the product with the stock the API returns

#### Scenario: Pending

- **WHEN** the transaction stays pending for more than 10 seconds
- **THEN** the page doesn't redirect, and the 10 seconds start when the status is final

#### Scenario: Stay

- **WHEN** the customer presses "Stay on this page"
- **THEN** the page doesn't redirect and the message and the button are gone

#### Scenario: Left earlier

- **WHEN** the customer presses Try again before the 10 seconds
- **THEN** the checkout opens and nothing redirects it

#### Scenario: Opened from a link

- **WHEN** a final transaction is opened without having just paid
- **THEN** the page doesn't redirect
