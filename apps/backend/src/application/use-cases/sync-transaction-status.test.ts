import type { TransactionStatus } from '../../domain/transaction/transaction';
import { gatewayError, transactionNotFound } from '../../shared/errors';
import { err, ok } from '../../shared/result';
import { aTransaction, mockGateway, mockTransactions } from '../../test/fakes';
import { SyncTransactionStatus } from './sync-transaction-status';

const setup = () => {
  const transactions = mockTransactions();
  const gateway = mockGateway();
  return { useCase: new SyncTransactionStatus(transactions, gateway), transactions, gateway };
};

describe('SyncTransactionStatus', () => {
  it.each<TransactionStatus>(['APPROVED', 'DECLINED', 'ERROR'])(
    'returns a %s transaction as stored without calling the gateway',
    async (status) => {
      const { useCase, transactions, gateway } = setup();
      const stored = aTransaction({ status, gatewayTransactionId: 'g1' });
      transactions.findById.mockResolvedValue(stored);
      expect(await useCase.execute('t1')).toEqual(ok(stored));
      expect(gateway.getStatus).not.toHaveBeenCalled();
    },
  );

  it('approves a pending transaction the gateway reports approved', async () => {
    const { useCase, transactions, gateway } = setup();
    transactions.findById.mockResolvedValue(aTransaction({ gatewayTransactionId: 'g1' }));
    gateway.getStatus.mockResolvedValue(ok('APPROVED'));
    const approved = aTransaction({ status: 'APPROVED', gatewayTransactionId: 'g1' });
    expect(await useCase.execute('t1')).toEqual(ok(approved));
    expect(gateway.getStatus).toHaveBeenCalledWith('g1');
    expect(transactions.applyResolution).toHaveBeenCalledWith({
      transaction: approved,
      effects: { deliveryStatus: 'ASSIGNED', stockToRelease: 0 },
    });
  });

  it('returns the stored transaction when another request finalized it first', async () => {
    const { useCase, transactions, gateway } = setup();
    transactions.findById.mockResolvedValue(aTransaction({ gatewayTransactionId: 'g1' }));
    gateway.getStatus.mockResolvedValue(ok('DECLINED'));
    const winner = aTransaction({ status: 'APPROVED', gatewayTransactionId: 'g1' });
    transactions.applyResolution.mockResolvedValue(winner);
    expect(await useCase.execute('t1')).toEqual(ok(winner));
  });

  it('returns a transaction the gateway still reports pending unchanged', async () => {
    const { useCase, transactions, gateway } = setup();
    const stored = aTransaction({ gatewayTransactionId: 'g1' });
    transactions.findById.mockResolvedValue(stored);
    gateway.getStatus.mockResolvedValue(ok('PENDING'));
    expect(await useCase.execute('t1')).toEqual(ok(stored));
    expect(transactions.applyResolution).not.toHaveBeenCalled();
  });

  it('returns the pending transaction unchanged when the gateway query fails', async () => {
    const { useCase, transactions, gateway } = setup();
    const stored = aTransaction({ gatewayTransactionId: 'g1' });
    transactions.findById.mockResolvedValue(stored);
    gateway.getStatus.mockResolvedValue(err(gatewayError('unavailable')));
    expect(await useCase.execute('t1')).toEqual(ok(stored));
    expect(transactions.applyResolution).not.toHaveBeenCalled();
  });

  it('returns a pending transaction without a gateway id without calling the gateway', async () => {
    const { useCase, transactions, gateway } = setup();
    const stored = aTransaction({ gatewayTransactionId: null });
    transactions.findById.mockResolvedValue(stored);
    expect(await useCase.execute('t1')).toEqual(ok(stored));
    expect(gateway.getStatus).not.toHaveBeenCalled();
  });

  it('returns transaction-not-found for an unknown id', async () => {
    const { useCase, transactions } = setup();
    transactions.findById.mockResolvedValue(null);
    expect(await useCase.execute('nope')).toEqual(err(transactionNotFound('nope')));
  });
});
