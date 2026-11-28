import type { PaymentGateway } from '../../domain/payment/payment-gateway.port';
import type { Transaction } from '../../domain/transaction/transaction';
import { resolveTransaction } from '../../domain/transaction/transaction';
import type { TransactionRepository } from '../../domain/transaction/transaction-repository.port';
import type { InvalidStatusTransition, TransactionNotFound } from '../../shared/errors';
import { transactionNotFound } from '../../shared/errors';
import type { Result } from '../../shared/result';
import { err, ok } from '../../shared/result';

export class SyncTransactionStatus {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly gateway: PaymentGateway,
  ) {}

  async execute(
    id: string,
  ): Promise<Result<Transaction, TransactionNotFound | InvalidStatusTransition>> {
    const transaction = await this.transactions.findById(id);
    if (!transaction) return err(transactionNotFound(id));
    if (transaction.status !== 'PENDING' || !transaction.gatewayTransactionId) {
      return ok(transaction);
    }

    const status = await this.gateway.getStatus(transaction.gatewayTransactionId);
    if (!status.ok || status.value === 'PENDING') return ok(transaction);

    const resolution = resolveTransaction(transaction, { status: status.value });
    if (!resolution.ok) return resolution;
    await this.transactions.applyResolution(resolution.value);
    return ok(resolution.value.transaction);
  }
}
