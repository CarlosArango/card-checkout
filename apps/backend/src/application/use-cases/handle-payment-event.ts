import type { ConfirmedCharge, PaymentGateway } from '../../domain/payment/payment-gateway.port';
import type { Transaction } from '../../domain/transaction/transaction';
import { resolveTransaction } from '../../domain/transaction/transaction';
import type { TransactionRepository } from '../../domain/transaction/transaction-repository.port';
import type { EventRejected, GatewayError, InvalidStatusTransition } from '../../shared/errors';
import type { Result } from '../../shared/result';
import { map, ok } from '../../shared/result';

export type EventOutcome =
  | { readonly type: 'recorded' | 'ignored' }
  | { readonly type: 'mismatched'; readonly transactionId: string };

const matches = (transaction: Transaction, charge: ConfirmedCharge): boolean =>
  charge.amountInCents === transaction.totalInCents &&
  charge.currency === 'COP' &&
  (transaction.gatewayTransactionId ?? charge.gatewayTransactionId) === charge.gatewayTransactionId;

export class HandlePaymentEvent {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly gateway: PaymentGateway,
  ) {}

  async execute(
    event: unknown,
  ): Promise<Result<EventOutcome, EventRejected | GatewayError | InvalidStatusTransition>> {
    const confirmed = await this.gateway.confirmEvent(event);
    if (!confirmed.ok) return confirmed;
    const charge = confirmed.value;

    const transaction = charge && (await this.transactions.findByReference(charge.reference));
    if (!charge || !transaction) return ok({ type: 'ignored' });
    if (!matches(transaction, charge)) {
      return ok({ type: 'mismatched', transactionId: transaction.id });
    }
    const nothingNew = charge.status === 'PENDING' && transaction.gatewayTransactionId !== null;
    if (transaction.status !== 'PENDING' || nothingNew) return ok({ type: 'ignored' });

    const resolution = resolveTransaction(transaction, charge);
    if (resolution.ok) await this.transactions.applyResolution(resolution.value);
    return map(resolution, () => ({ type: 'recorded' }));
  }
}
