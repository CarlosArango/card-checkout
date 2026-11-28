import type { InvalidStatusTransition } from '../../shared/errors';
import { invalidStatusTransition } from '../../shared/errors';
import type { Result } from '../../shared/result';
import { err, ok } from '../../shared/result';
import type { DeliveryStatus } from '../delivery/delivery';
import type { Totals } from './totals';

export type TransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR';

export type Transaction = Totals & {
  readonly id: string;
  readonly reference: string;
  readonly idempotencyKey: string;
  readonly productId: string;
  readonly customerId: string;
  readonly deliveryId: string;
  readonly quantity: number;
  readonly status: TransactionStatus;
  readonly gatewayTransactionId: string | null;
  readonly cardBrand: string;
  readonly cardLast4: string;
};

export type GatewayOutcome = {
  readonly status: TransactionStatus;
  readonly gatewayTransactionId?: string | null;
};

export type ResolutionEffects = {
  readonly deliveryStatus: Exclude<DeliveryStatus, 'PENDING'>;
  readonly stockToRelease: number;
};

export type Resolution = {
  readonly transaction: Transaction;
  readonly effects: ResolutionEffects | null;
};

const effectsOf = (
  status: Exclude<TransactionStatus, 'PENDING'>,
  quantity: number,
): ResolutionEffects =>
  status === 'APPROVED'
    ? { deliveryStatus: 'ASSIGNED', stockToRelease: 0 }
    : { deliveryStatus: 'CANCELLED', stockToRelease: quantity };

export const resolveTransaction = (
  transaction: Transaction,
  outcome: GatewayOutcome,
): Result<Resolution, InvalidStatusTransition> => {
  if (transaction.status !== 'PENDING') {
    return err(invalidStatusTransition(transaction.status, outcome.status));
  }
  const resolved: Transaction = {
    ...transaction,
    status: outcome.status,
    gatewayTransactionId: outcome.gatewayTransactionId ?? transaction.gatewayTransactionId,
  };
  return ok({
    transaction: resolved,
    effects: outcome.status === 'PENDING' ? null : effectsOf(outcome.status, transaction.quantity),
  });
};
