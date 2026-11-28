import { invalidStatusTransition } from '../../shared/errors';
import { err } from '../../shared/result';
import type { Transaction, TransactionStatus } from './transaction';
import { resolveTransaction } from './transaction';

const pending: Transaction = {
  id: 't1',
  reference: 'ref-1',
  idempotencyKey: 'key-1',
  productId: 'p1',
  customerId: 'c1',
  deliveryId: 'd1',
  quantity: 1,
  amountInCents: 100000,
  baseFeeInCents: 250000,
  deliveryFeeInCents: 800000,
  totalInCents: 1150000,
  status: 'PENDING',
  gatewayTransactionId: null,
  cardBrand: 'VISA',
  cardLast4: '4242',
};

describe('resolveTransaction', () => {
  it.each<TransactionStatus>(['APPROVED', 'DECLINED', 'ERROR'])(
    'moves a pending transaction to %s',
    (status) => {
      const result = resolveTransaction(pending, { status, gatewayTransactionId: 'g1' });
      expect(result.ok && result.value.transaction).toMatchObject({
        status,
        gatewayTransactionId: 'g1',
      });
    },
  );

  it.each<[TransactionStatus, TransactionStatus]>([
    ['APPROVED', 'DECLINED'],
    ['DECLINED', 'APPROVED'],
    ['ERROR', 'PENDING'],
    ['APPROVED', 'APPROVED'],
  ])('rejects moving a %s transaction to %s', (from, to) => {
    expect(resolveTransaction({ ...pending, status: from }, { status: to })).toEqual(
      err(invalidStatusTransition(from, to)),
    );
  });

  it('keeps a pending transaction pending with no effects and stores the gateway id', () => {
    const result = resolveTransaction(pending, { status: 'PENDING', gatewayTransactionId: 'g1' });
    expect(result.ok && result.value).toEqual({
      transaction: { ...pending, gatewayTransactionId: 'g1' },
      effects: null,
    });
  });

  it('keeps an existing gateway id when the outcome has none', () => {
    const result = resolveTransaction(
      { ...pending, gatewayTransactionId: 'g1' },
      { status: 'APPROVED' },
    );
    expect(result.ok && result.value.transaction.gatewayTransactionId).toBe('g1');
  });

  it('assigns the delivery and releases no stock on approval', () => {
    const result = resolveTransaction(pending, { status: 'APPROVED' });
    expect(result.ok && result.value.effects).toEqual({
      deliveryStatus: 'ASSIGNED',
      stockToRelease: 0,
    });
  });

  it.each<TransactionStatus>(['DECLINED', 'ERROR'])(
    'cancels the delivery and releases the quantity on %s',
    (status) => {
      const result = resolveTransaction({ ...pending, quantity: 1 }, { status });
      expect(result.ok && result.value.effects).toEqual({
        deliveryStatus: 'CANCELLED',
        stockToRelease: 1,
      });
    },
  );
});
