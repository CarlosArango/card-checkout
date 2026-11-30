import type { ConfirmedCharge } from '../../domain/payment/payment-gateway.port';
import type { TransactionStatus } from '../../domain/transaction/transaction';
import { eventRejected, gatewayError } from '../../shared/errors';
import { err, ok } from '../../shared/result';
import { aTransaction, mockGateway, mockTransactions } from '../../test/fakes';
import { HandlePaymentEvent } from './handle-payment-event';

const aCharge = (overrides: Partial<ConfirmedCharge> = {}): ConfirmedCharge => ({
  gatewayTransactionId: 'g1',
  status: 'APPROVED',
  reference: 'ref-1',
  amountInCents: 1150000,
  currency: 'COP',
  ...overrides,
});

const event = { event: 'anything' };

const setup = (charge: ConfirmedCharge | null = aCharge()) => {
  const transactions = mockTransactions();
  const gateway = mockGateway();
  gateway.confirmEvent.mockResolvedValue(ok(charge));
  transactions.findByReference.mockResolvedValue(aTransaction());
  return { useCase: new HandlePaymentEvent(transactions, gateway), transactions, gateway };
};

describe('HandlePaymentEvent', () => {
  it.each<[TransactionStatus, object | null]>([
    ['APPROVED', { deliveryStatus: 'ASSIGNED', stockToRelease: 0 }],
    ['DECLINED', { deliveryStatus: 'CANCELLED', stockToRelease: 1 }],
    ['ERROR', { deliveryStatus: 'CANCELLED', stockToRelease: 1 }],
    ['PENDING', null],
  ])('records a confirmed %s for a purchase without a gateway id', async (status, effects) => {
    const { useCase, transactions, gateway } = setup(aCharge({ status }));

    expect(await useCase.execute(event)).toEqual(ok({ type: 'recorded' }));

    expect(gateway.confirmEvent).toHaveBeenCalledWith(event);
    expect(transactions.findByReference).toHaveBeenCalledWith('ref-1');
    expect(transactions.applyResolution).toHaveBeenCalledWith({
      transaction: aTransaction({ status, gatewayTransactionId: 'g1' }),
      effects,
    });
  });

  it('records the result of a purchase that has the same gateway id', async () => {
    const { useCase, transactions } = setup(aCharge({ status: 'DECLINED' }));
    transactions.findByReference.mockResolvedValue(aTransaction({ gatewayTransactionId: 'g1' }));
    expect(await useCase.execute(event)).toEqual(ok({ type: 'recorded' }));
    expect(transactions.applyResolution).toHaveBeenCalledTimes(1);
  });

  it.each<[string, Partial<ConfirmedCharge>, string | null]>([
    ['amount', { amountInCents: 1 }, null],
    ['currency', { currency: 'USD' }, null],
    ['gateway id', { gatewayTransactionId: 'g2' }, 'g1'],
  ])('changes nothing when the %s does not match', async (_, charge, gatewayTransactionId) => {
    const { useCase, transactions } = setup(aCharge(charge));
    transactions.findByReference.mockResolvedValue(aTransaction({ gatewayTransactionId }));
    expect(await useCase.execute(event)).toEqual(ok({ type: 'mismatched', transactionId: 't1' }));
    expect(transactions.applyResolution).not.toHaveBeenCalled();
  });

  it.each<TransactionStatus>(['APPROVED', 'DECLINED', 'ERROR'])(
    'ignores an event for a purchase that is already %s',
    async (status) => {
      const { useCase, transactions } = setup();
      transactions.findByReference.mockResolvedValue(aTransaction({ status }));
      expect(await useCase.execute(event)).toEqual(ok({ type: 'ignored' }));
      expect(transactions.applyResolution).not.toHaveBeenCalled();
    },
  );

  it('ignores a pending status that adds no gateway id', async () => {
    const { useCase, transactions } = setup(aCharge({ status: 'PENDING' }));
    transactions.findByReference.mockResolvedValue(aTransaction({ gatewayTransactionId: 'g1' }));
    expect(await useCase.execute(event)).toEqual(ok({ type: 'ignored' }));
    expect(transactions.applyResolution).not.toHaveBeenCalled();
  });

  it('ignores an event of another type', async () => {
    const { useCase, transactions } = setup(null);
    expect(await useCase.execute(event)).toEqual(ok({ type: 'ignored' }));
    expect(transactions.findByReference).not.toHaveBeenCalled();
  });

  it('ignores a reference with no purchase', async () => {
    const { useCase, transactions } = setup();
    transactions.findByReference.mockResolvedValue(null);
    expect(await useCase.execute(event)).toEqual(ok({ type: 'ignored' }));
    expect(transactions.applyResolution).not.toHaveBeenCalled();
  });

  it.each([eventRejected(), gatewayError('timeout')])('returns %o as is', async (error) => {
    const { useCase, transactions, gateway } = setup();
    gateway.confirmEvent.mockResolvedValue(err(error));
    expect(await useCase.execute(event)).toEqual(err(error));
    expect(transactions.findByReference).not.toHaveBeenCalled();
  });
});
