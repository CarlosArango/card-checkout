# Design

## Context

- A payment often settles in the same request, so the status page may never see it pending. Seeing a change of status can't be what triggers the redirect.
- An approved payment clears the saved transaction id, so storage can't tell either.
- The page already drops the cached products when the status is final.

## Goals / Non-Goals

**Goals:**

- A customer who just paid returns to the product. Nobody who opens an old result is moved.

**Non-Goals:**

- Redirecting while pending, not found or failed to load.

## Decisions

- **`usePayment` marks the navigation** to the status page with a `justPaid` history state. It survives a refresh, and a pasted link doesn't have it.
- **The redirect replaces the history entry,** so Back doesn't return to a page that redirects again.
- **Every final status redirects,** because the process asks for it whether the payment completed or failed. Declined and error keep Try again during the wait.
- **10 seconds and a "Stay on this page" button:** WCAG 2.2.1 requires a time limit that can be turned off. The message is announced once, with no ticking countdown.
- **`stockLabel` always returns a label:** above 5 units, kind `available` with the neutral badge, so low stock stays the only one that calls attention. The two `StockBadge` components only lose their empty case.
- **The button's text** also gets used in the low-width bar; it is checked at 320 px.

## Risks / Trade-offs

- [The customer is moved while reading the reference] → They can stay, and the reference remains at the transaction's URL.
- [A longer button at 320 px] → If it doesn't fit, its text wraps instead of overflowing.
