import type { CreateTransactionRequest } from '@card-checkout/contracts';
import { isUuid } from '../../../domain/uuid';

/** `unknown` means the purchase may exist: pay again with the same key. */
export type PaymentFailure = 'sold-out' | 'unavailable' | 'invalid' | 'unknown';
export type PaymentResult = { kind: 'recorded'; transactionId: string } | { kind: PaymentFailure };

/** Longer than the API's own limit (15 s), so the browser doesn't give up first. */
const TIMEOUT_MS = 20_000;

const refusals: Partial<Record<string, PaymentFailure>> = {
  '409 InsufficientStock': 'sold-out',
  '404 ProductNotFound': 'unavailable',
};

/**
 * Plain `fetch`, because the body carries the card token. Results hold only a kind: an error's
 * content could echo the request.
 */
export async function createTransaction(
  request: CreateTransactionRequest,
  idempotencyKey: string,
): Promise<PaymentResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${__API_URL__}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(request),
      signal: controller.signal,
    });
    if (response.status === 400) return { kind: 'invalid' };
    const body = (await response.json()) as { id?: unknown; code?: unknown } | null;
    if (response.status === 201 && isUuid(body?.id)) {
      return { kind: 'recorded', transactionId: body.id };
    }
    return { kind: refusals[`${response.status} ${String(body?.code)}`] ?? 'unknown' };
  } catch {
    return { kind: 'unknown' };
  } finally {
    clearTimeout(timer);
  }
}
