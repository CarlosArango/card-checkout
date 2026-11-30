# Proposal

## Why

A charge whose answer is lost (a timeout, a dropped connection, a 5xx or an unreadable body) is recorded as a final ERROR and its stock is released, although the gateway may have charged the customer. Also, a pending purchase is only updated while someone has its status page open, and one without a gateway id is never updated. The gateway sends events about its transactions, so the API can learn those results. The architecture left both out until now; they are needed before switching to the sandbox.

## What Changes

- A charge that the gateway rejects stays an ERROR. A charge with an unclear result stays PENDING, with its stock reserved.
- An answer with an id and an unknown status keeps the id and stays PENDING, so the existing status read can finish it.
- New `POST /api/v1/payment-events`, which the gateway calls. The API checks the event's checksum, then reads the transaction back from the gateway with the private key and records that answer. Nothing in the event decides the outcome.
- **BREAKING (configuration):** sandbox mode also requires `PAYMENT_EVENTS_SECRET`, a `test_events_` secret. Fake mode needs nothing and rejects every event.

Out of scope:

- Expiring purchases. One whose charge never reached the gateway gets no event, so it stays PENDING and holds its unit until someone resolves it by hand. The same happens if every delivery of its event fails.
- Finding a transaction by reference at the gateway: that endpoint could not be confirmed in the documentation.
- Voids after approval, widget and hosted checkout, payment retries, frontend changes.
- Registering the events URL in the gateway's dashboard, creating the SSM parameter, deploying, and testing with real sandbox keys. The live event path stays unverified until then.

Delivered as one branch (`feat/payment-events`) and one PR.

## Capabilities

### New Capabilities

- `payment-events`: receiving the gateway's events, proving they are genuine and recording the confirmed result.

### Modified Capabilities

- `payments`: which charge failures end the purchase and which keep it pending.
- `payment-gateway`: rejected and unclear charges, unknown status at charge, the events secret.
- `transaction-lifecycle`: where the gateway is queried for a status.
- `http-api`: the new route and its errors.

## Impact

- Backend: the gateway port and both adapters, the pay use case, a new use case and controller, one repository lookup, configuration and its AWS loader.
- `README.md`, `docs/architecture.md` and `.env.example`.
- No migration (`reference` is already unique), dependency, infrastructure resource or frontend change. The current route already sends `/api/*` to the API.
