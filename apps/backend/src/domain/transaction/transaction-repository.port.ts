import type { IdempotencyKeyTaken, InsufficientStock, ProductNotFound } from '../../shared/errors';
import type { Result } from '../../shared/result';
import type { CustomerDetails } from '../customer/customer';
import type { DeliveryAddress } from '../delivery/delivery';
import type { Totals } from './totals';
import type { Resolution, Transaction } from './transaction';

export type PurchaseDraft = {
  readonly reference: string;
  readonly idempotencyKey: string;
  readonly productId: string;
  readonly quantity: number;
  readonly totals: Totals;
  readonly customer: CustomerDetails;
  readonly delivery: DeliveryAddress;
  readonly card: { readonly brand: string; readonly last4: string };
};

export type CreatePendingError = ProductNotFound | InsufficientStock | IdempotencyKeyTaken;

export interface TransactionRepository {
  findById(id: string): Promise<Transaction | null>;
  findByReference(reference: string): Promise<Transaction | null>;
  findByIdempotencyKey(key: string): Promise<Transaction | null>;
  /** Atomically upserts the customer by email, reserves stock, and inserts the pending transaction and delivery. */
  createPending(draft: PurchaseDraft): Promise<Result<Transaction, CreatePendingError>>;
  /**
   * Atomically persists the transaction and applies the resolution's stock and delivery effects,
   * only if the stored transaction is still pending. Returns the transaction as stored afterwards.
   */
  applyResolution(resolution: Resolution): Promise<Transaction>;
}
