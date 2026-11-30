# payment-events Specification

## Purpose

Defines how the API learns a payment's result from the events the gateway sends: how it proves an event is genuine, where the recorded result comes from, and what it answers so that deliveries are retried only when a retry can help.

## Requirements

### Requirement: Only genuine sandbox events are accepted

In sandbox mode, the API SHALL accept an event only when its environment is `test` and its checksum is genuine. Otherwise it SHALL answer 401 without calling the gateway or changing anything. In fake mode, it SHALL answer every event with 401.

#### Scenario: Forged event

- **WHEN** a signed value, the timestamp or the checksum is changed, or the checksum was made with another secret
- **THEN** the response is 401, the gateway is not called and no transaction changes

#### Scenario: Other environment

- **WHEN** an event with a matching checksum has environment `prod`
- **THEN** the response is 401

#### Scenario: Fake mode

- **WHEN** any event arrives in fake mode
- **THEN** the response is 401

### Requirement: The checksum covers the properties each event lists

An event's checksum SHALL be genuine only when it equals the SHA-256 hex of the values its own list of signed properties names, in that order, then its integer timestamp, then the events secret. The list SHALL not be empty, and each name SHALL lead to a string, number or boolean inside the event's data. Letter case SHALL not matter, and the comparison SHALL take constant time.

#### Scenario: Genuine event

- **WHEN** an event arrives whose checksum matches its own list of signed properties, in lower or upper case
- **THEN** it is accepted

#### Scenario: Other signed properties

- **WHEN** an event lists different properties, or the same in another order, and its checksum matches them
- **THEN** it is accepted

#### Scenario: Malformed event

- **WHEN** the body is missing the data, the signature, the timestamp or the checksum, lists no signed properties, or names one that does not exist or is an object
- **THEN** the response is 401

### Requirement: The recorded result comes from the gateway

For a genuine `transaction.updated` event whose transaction id is one of the signed properties, the API SHALL read that transaction from the gateway with the private key. It SHALL find the purchase by the reference in that answer and record the status in that answer. The event's own reference, status and amount SHALL not decide anything. A transaction id that is not signed SHALL be answered with 401.

#### Scenario: Approved event for an unclear charge

- **WHEN** a purchase is pending without a gateway id, and an event for `g1` arrives that the gateway confirms as approved for that purchase's reference and total
- **THEN** the purchase is approved with gateway id `g1`, its delivery is assigned, and the response is 200

#### Scenario: Declined while nobody is watching

- **WHEN** a pending purchase with gateway id `g1` gets an event for `g1` that the gateway confirms as declined
- **THEN** the purchase is declined, its stock is released once, its delivery is cancelled, and the response is 200

#### Scenario: Altered reference

- **WHEN** a genuine event is sent again with another purchase's reference, which is not a signed property
- **THEN** only the purchase whose reference the gateway returns can change

#### Scenario: Still pending

- **WHEN** the gateway confirms the transaction as pending for a purchase without a gateway id
- **THEN** the purchase stays pending and stores the id, so it can be followed by polling

#### Scenario: Unsigned transaction id

- **WHEN** an event's checksum matches but its signed properties do not include the transaction id
- **THEN** the response is 401 and the gateway is not called

### Requirement: The confirmed transaction must match the purchase

The API SHALL change a purchase only when the confirmed amount equals its total, the confirmed currency is COP, and the purchase has no gateway id or has the same one. Otherwise it SHALL change nothing, SHALL log one line with the purchase's id and no event or gateway content, and SHALL answer 200.

#### Scenario: Other amount or currency

- **WHEN** the gateway confirms the purchase's reference with a different amount or currency
- **THEN** the purchase stays pending and the response is 200

#### Scenario: Other gateway transaction

- **WHEN** the purchase already has gateway id `g1` and the confirmed transaction is `g2`
- **THEN** the purchase is unchanged and the response is 200

### Requirement: Deliveries are retried only when it can help

A genuine event SHALL be answered with 200 when there is nothing to do: another event type, a reference with no purchase, or a purchase that is already final. A failed read from the gateway SHALL be answered with 502, so the gateway sends the event again. Receiving the same event more than once SHALL have the effect of receiving it once.

#### Scenario: Nothing to do

- **WHEN** a genuine event has another type, its confirmed reference matches no purchase, or its purchase is already final
- **THEN** the response is 200 and nothing changes

#### Scenario: Gateway unavailable

- **WHEN** a genuine event arrives and reading its transaction fails
- **THEN** the response is 502 with code `GatewayError`, and the purchase is unchanged

#### Scenario: Delivered twice

- **WHEN** the same declined event is delivered twice, one after the other or at the same time
- **THEN** both are answered with 200 and the stock is released once

### Requirement: Events leak nothing

No response or log SHALL include the event's content, its checksum, the gateway's answer, the private key or the events secret.

#### Scenario: Rejected event

- **WHEN** an event with a customer email is rejected
- **THEN** neither the response nor the logs contain the email, the checksum or the events secret
