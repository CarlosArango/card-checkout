# Design

## Context

`CreateAndPayTransaction` records the purchase as pending, charges, and turns any gateway failure into a final ERROR. `SyncTransactionStatus` updates a pending purchase only when someone reads it, and only if it has a gateway id. The architecture listed the webhook and reconciling a timed-out charge as future improvements, because neither mattered in fake mode.

What the gateway's documentation says about events, as read on 2026-11-29:

- An event is a POST with `event`, `data`, `environment`, `signature` (`properties`, `checksum`), `timestamp` and `sent_at`.
- The checksum is the SHA-256 of the values `properties` points to inside `data`, the timestamp and the events secret. `properties` may change and must be read from each event. The example signs the transaction's id, status and amount, but **not its reference**, and shows the checksum in upper case.
- Any answer other than 200 is retried after 30 minutes, 3 hours and 24 hours.
- A transaction can be read by id only with the private key, from a server.

None of it has been tried against the real sandbox.

## Goals / Non-Goals

**Goals:** never finalize a purchase whose charge may have gone through; learn results without an open browser; trust only what the gateway confirms.

**Non-Goals:** expiry, lookup by reference, voids after approval, any frontend or infrastructure change.

## Decisions

### 1. A charge fails in two ways

`charge` returns `Result<GatewayCharge, ChargeRejected | GatewayError>`. `ChargeRejected` means the gateway answered that it did not accept the request: a 4xx other than 408, or an unrecognized fake token. `GatewayError` keeps meaning "no usable answer". The use case records ERROR for the first. For the second it returns the pending transaction and writes nothing, so it cannot overwrite a result an event recorded meanwhile.

_Alternative:_ keep everything pending. A 422 would then hold stock until someone intervened, although its result is known.

### 2. An id with an unknown status is kept

The charge answers PENDING with the id, and the existing status read finishes the purchase. Today the id is dropped.

### 3. The event is only a signal

A genuine event's signed id is used to read the transaction with the private key. Reference, amount, currency and status come from that answer.

_Why:_ the reference is not signed in the documented events. Someone who holds one genuine event could change its reference and have another purchase marked as approved. The signed list is also chosen by the sender. Reading the transaction back makes both irrelevant, and gives a replayed old event the current status instead of its own.

_Cost:_ one gateway call per genuine event. If it fails, 502 makes the gateway retry. The checksum is checked first, so outsiders can't trigger calls.

### 4. Verification lives in the adapter

`PaymentGateway` gains one method:

```ts
confirmEvent(event: unknown): Promise<Result<ConfirmedCharge | null, EventRejected | GatewayError>>;
```

`ConfirmedCharge` is the id, reference, amount, currency and status. `null` is a genuine event of another type. The fake rejects everything. A new `HandlePaymentEvent` use case looks up the purchase with `findByReference`, applies the match rules, and records the result with `resolveTransaction` and `applyResolution`. Those already apply it at most once, under concurrency too.

_Alternative:_ verify in the controller. It would put the checksum, which is gateway detail, in HTTP code.

### 5. The controller takes an unvalidated body

The global pipe forbids unknown fields and would answer 400. The handler takes `@Body() event: unknown`, which the pipe leaves alone, and the adapter reads fields defensively. Property paths are walked through own properties only, so `__proto__` and the like don't resolve. A test sends a full event over HTTP, through the real pipe.

### 6. Answers

401 for anything not proven genuine, with one fixed message for every reason. 502 for a failed read. 200 with an empty body otherwise, even when the purchase does not match: a retry would not fix it.

### 7. The events secret is required in sandbox mode

It is the only way an unclear charge gets resolved, so starting without it would bring the problem back. It uses the existing `test_` prefix check, the `events-secret` SSM parameter under the path the functions may already read, and `PAYMENT_EVENTS_SECRET`, already in `.env.example` as unused.

## Risks / Trade-offs

- **[Risk] A charge that never reached the gateway holds one unit forever.** → Accepted, and stated in the proposal. Releasing it on a timer is a separate decision: it needs a scheduler, and a wait longer than the 24 hours of event retries.
- **[Risk] The customer of an unclear charge waits on the status page.** → It already says it takes longer than usual after 30 seconds and links back. It finishes by itself when the event arrives.
- **[Risk] Live events may differ from the documentation.** → Nothing is recorded unless checksum and read-back agree. The opt-in sandbox test can't receive events, so the first live event must be checked by hand.
- **[Risk] The 4xx rule may not hold for every answer.** → 408 counts as unclear. Also, 409 is not documented in what was read: if the live sandbox shows it for a duplicate reference, revisit it.
- **[Risk] Events could flood the endpoint.** → API Gateway already throttles every route, and an unproven event costs one hash and no I/O.
- **[Trade-off] Local development can't receive events** because the gateway can't reach localhost. Fake mode doesn't need them.

## Migration Plan

There is no data migration. The deployment runs in fake mode, so shipping this changes nothing visible. To use the sandbox later: create the `events-secret` parameter, register `<site>/api/v1/payment-events` in the gateway's sandbox dashboard, then set `PAYMENT_GATEWAY=sandbox`. Rollback is reverting the PR.

## Open Questions

None that block implementation.
