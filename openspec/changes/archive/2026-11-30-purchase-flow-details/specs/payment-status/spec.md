# Spec Delta

## ADDED Requirements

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
