# Spec Delta

## ADDED Requirements

### Requirement: Resolution is applied at most once

Recording a final status SHALL take effect only if the stored transaction is still pending at that moment; if another request already finalized it, the second attempt SHALL change nothing, so stock is never released twice and a delivery never changes after it is assigned or cancelled.

#### Scenario: Concurrent final statuses

- **WHEN** two requests try to record a final status for the same pending transaction at the same time
- **THEN** exactly one takes effect, and the product's stock and the delivery reflect only that one

#### Scenario: Late attempt on a final transaction

- **WHEN** a declined status is recorded for a transaction that is already approved in storage
- **THEN** the stored transaction stays approved, its delivery stays assigned and the product's stock does not change
