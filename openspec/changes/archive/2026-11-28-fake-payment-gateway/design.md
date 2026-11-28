# Design

## Context

The `PaymentGateway` port already defines `charge` and `getStatus`, and the use cases already handle every outcome:

- **`CreateAndPayTransaction`:** a PENDING charge keeps the transaction PENDING with its gateway id; a gateway error records ERROR and releases the stock.
- **`SyncTransactionStatus`:** a final status resolves the transaction; PENDING or a gateway error leaves it PENDING.

The module binds `NotConfiguredPaymentGateway`, so every purchase ends as ERROR today. We have no sandbox keys yet, so this change binds a fake instead of the real adapter.

## Goals / Non-Goals

**Goals:**

- Approved, declined and error purchases work end to end locally and when deployed, with no keys.
- The fake behaves like the sandbox where the frontend can see it: charges answer PENDING, and polling resolves them.
- The request contract reaches its final shape (two acceptance tokens).

**Non-Goals:**

- HTTP calls, request signing and key checks (the later real adapter).
- Simulated delays or random outcomes.

## Decisions

### The outcome travels in the card token

The fake only sees `ChargeRequest`, which holds the card token but not the card number. So the frontend's fake tokenizer will build `tok_fake_<last4>_<random>`, and the fake parses the last four digits with `/^tok_fake_(\d{4})_\S+$/`.

- **Why the token:** the port stays unchanged, and the fake needs nothing beyond what the real gateway gets.
- **Safe to carry:** the last four digits are display data we already store.
- **Alternative rejected:** adding `last4` to `ChargeRequest`. That changes the port only to serve a fake.

### Stateless gateway ids

`charge` returns `fake_<STATUS>_<uuid>` with status PENDING, and `getStatus` parses the status back out of the id.

- **Why:** the API will run on Lambda, where memory is not shared between instances or kept across cold starts. An in-memory map would lose pending charges.
- **Alternative rejected:** storing the fake's state in PostgreSQL. That is test-only schema for a stand-in.

### The first status read resolves

There is no artificial delay. The frontend still sees PENDING right after paying and resolves on its first poll, which exercises the same code path as the sandbox.

- **Why:** a delay adds time-dependent tests for little value.

### UUIDs from an injected generator

`FakePaymentGateway` takes `generateId: () => string`. The module passes `randomUUID`, and tests pass a fixed function, so ids are predictable.

### `personalDataAuthToken` in the API and the port

`CreateTransactionRequest`, `CreateTransactionDto` (`Text(512)`), `CreateAndPayInput` and `ChargeRequest` gain `personalDataAuthToken`. Like the acceptance token, it is only passed to the charge, never stored or returned. The fake ignores both tokens; the real adapter will forward them.

- **Why now:** the frontend is built against this request, and the real gateway requires both tokens. Adding the field later would break the client.

## Risks / Trade-offs

- **A deployed fake accepts any `tok_fake_…` token.** Nothing real is charged, and the challenge runs on sandbox only. Mitigation: the README and the architecture doc state that the fake is bound until the real adapter lands.
- **The fake can drift from the real gateway.** Mitigation: it mirrors only the documented behavior (PENDING, then a final status from the test cards), and the real adapter change replaces the binding without touching the use cases.
