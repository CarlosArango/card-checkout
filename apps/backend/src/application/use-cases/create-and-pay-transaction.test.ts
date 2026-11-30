import type { TransactionStatus } from '../../domain/transaction/transaction';
import {
  chargeRejected,
  gatewayError,
  idempotencyKeyTaken,
  insufficientStock,
  invalidStatusTransition,
  productNotFound,
} from '../../shared/errors';
import { err, ok } from '../../shared/result';
import {
  aProduct,
  aTransaction,
  fees,
  mockGateway,
  mockProducts,
  mockTransactions,
} from '../../test/fakes';
import type { CreateAndPayInput } from './create-and-pay-transaction';
import { CreateAndPayTransaction } from './create-and-pay-transaction';

const input: CreateAndPayInput = {
  idempotencyKey: 'key-1',
  productId: 'p1',
  quantity: 1,
  customer: { email: 'ana@example.com', fullName: 'Ana Gómez', phone: '3001234567' },
  delivery: {
    recipientName: 'Ana Gómez',
    phone: '3001234567',
    address: 'Calle 1 # 2-3',
    city: 'Bogotá',
    region: 'Cundinamarca',
    postalCode: '110111',
  },
  card: { token: 'tok_secret', brand: 'VISA', last4: '4242' },
  acceptanceToken: 'acc_1',
  personalDataAuthToken: 'auth_1',
  installments: 1,
};

const setup = () => {
  const transactions = mockTransactions();
  const products = mockProducts();
  const gateway = mockGateway();
  transactions.findByIdempotencyKey.mockResolvedValue(null);
  products.findById.mockResolvedValue(aProduct());
  transactions.createPending.mockResolvedValue(ok(aTransaction()));
  gateway.charge.mockResolvedValue(ok({ gatewayTransactionId: 'g1', status: 'APPROVED' }));
  const useCase = new CreateAndPayTransaction({
    transactions,
    products,
    gateway,
    fees,
    generateReference: () => 'ref-1',
  });
  return { useCase, transactions, products, gateway };
};

describe('CreateAndPayTransaction', () => {
  it('records the pending purchase with totals computed from the product price and fees', async () => {
    const { useCase, transactions } = setup();
    await useCase.execute(input);
    expect(transactions.createPending).toHaveBeenCalledWith(
      expect.objectContaining({
        reference: 'ref-1',
        idempotencyKey: 'key-1',
        productId: 'p1',
        quantity: 1,
        totals: {
          amountInCents: 100000,
          baseFeeInCents: 250000,
          deliveryFeeInCents: 800000,
          totalInCents: 1150000,
        },
        customer: input.customer,
        delivery: input.delivery,
      }),
    );
  });

  it('keeps only the card brand and last four digits in the recorded draft', async () => {
    const { useCase, transactions } = setup();
    await useCase.execute(input);
    const draft = transactions.createPending.mock.calls[0]?.[0];
    expect(draft?.card).toEqual({ brand: 'VISA', last4: '4242' });
    expect(JSON.stringify(draft)).not.toContain('tok_secret');
  });

  it('returns product-not-found for an unknown product without recording or charging', async () => {
    const { useCase, products, transactions, gateway } = setup();
    products.findById.mockResolvedValue(null);
    expect(await useCase.execute(input)).toEqual(err(productNotFound('p1')));
    expect(transactions.createPending).not.toHaveBeenCalled();
    expect(gateway.charge).not.toHaveBeenCalled();
  });

  it.each([insufficientStock('p1', 1), productNotFound('p1')])(
    'returns %o from recording without charging',
    async (error) => {
      const { useCase, transactions, gateway } = setup();
      transactions.createPending.mockResolvedValue(err(error));
      expect(await useCase.execute(input)).toEqual(err(error));
      expect(gateway.charge).not.toHaveBeenCalled();
    },
  );

  it('passes the returning customer email through so the repository upserts by email', async () => {
    const { useCase, transactions } = setup();
    await useCase.execute({ ...input, customer: { ...input.customer, fullName: 'Ana María' } });
    expect(transactions.createPending).toHaveBeenCalledWith(
      expect.objectContaining({
        customer: { email: 'ana@example.com', fullName: 'Ana María', phone: '3001234567' },
      }),
    );
  });

  it('returns the existing transaction for a repeated idempotency key without charging', async () => {
    const { useCase, transactions, gateway } = setup();
    const existing = aTransaction({ status: 'APPROVED' });
    transactions.findByIdempotencyKey.mockResolvedValue(existing);
    expect(await useCase.execute(input)).toEqual(ok(existing));
    expect(transactions.createPending).not.toHaveBeenCalled();
    expect(gateway.charge).not.toHaveBeenCalled();
  });

  it('returns the transaction recorded by a concurrent request with the same key', async () => {
    const { useCase, transactions, gateway } = setup();
    const winner = aTransaction({ id: 't-winner' });
    transactions.findByIdempotencyKey.mockResolvedValueOnce(null).mockResolvedValueOnce(winner);
    transactions.createPending.mockResolvedValue(err(idempotencyKeyTaken('key-1')));
    expect(await useCase.execute(input)).toEqual(ok(winner));
    expect(gateway.charge).not.toHaveBeenCalled();
  });

  it('returns the transaction that took the last unit with the same key', async () => {
    const { useCase, transactions, gateway } = setup();
    const winner = aTransaction({ id: 't-winner' });
    transactions.findByIdempotencyKey.mockResolvedValueOnce(null).mockResolvedValueOnce(winner);
    transactions.createPending.mockResolvedValue(err(insufficientStock('p1', 1)));
    expect(await useCase.execute(input)).toEqual(ok(winner));
    expect(gateway.charge).not.toHaveBeenCalled();
  });

  it('fails loudly if the key is taken but the transaction cannot be read', async () => {
    const { useCase, transactions } = setup();
    transactions.createPending.mockResolvedValue(err(idempotencyKeyTaken('key-1')));
    await expect(useCase.execute(input)).rejects.toThrow('key-1');
  });

  it('charges the gateway once with the reference, total, payment details and both acceptance tokens', async () => {
    const { useCase, gateway } = setup();
    await useCase.execute(input);
    expect(gateway.charge).toHaveBeenCalledTimes(1);
    expect(gateway.charge).toHaveBeenCalledWith({
      reference: 'ref-1',
      amountInCents: 1150000,
      currency: 'COP',
      customerEmail: 'ana@example.com',
      cardToken: 'tok_secret',
      acceptanceToken: 'acc_1',
      personalDataAuthToken: 'auth_1',
      installments: 1,
    });
  });

  it.each<[TransactionStatus, object | null]>([
    ['APPROVED', { deliveryStatus: 'ASSIGNED', stockToRelease: 0 }],
    ['DECLINED', { deliveryStatus: 'CANCELLED', stockToRelease: 1 }],
    ['PENDING', null],
  ])('records a %s answer from the gateway', async (status, effects) => {
    const { useCase, transactions, gateway } = setup();
    gateway.charge.mockResolvedValue(ok({ gatewayTransactionId: 'g1', status }));
    const result = await useCase.execute(input);
    const expected = aTransaction({ status, gatewayTransactionId: 'g1' });
    expect(result).toEqual(ok(expected));
    expect(transactions.applyResolution).toHaveBeenCalledWith({ transaction: expected, effects });
  });

  it('records a rejected charge as an ERROR transaction with stock released', async () => {
    const { useCase, transactions, gateway } = setup();
    gateway.charge.mockResolvedValue(err(chargeRejected('charge rejected (422)')));
    const result = await useCase.execute(input);
    expect(result).toEqual(ok(aTransaction({ status: 'ERROR' })));
    expect(transactions.applyResolution).toHaveBeenCalledWith({
      transaction: aTransaction({ status: 'ERROR' }),
      effects: { deliveryStatus: 'CANCELLED', stockToRelease: 1 },
    });
  });

  it('leaves an unclear charge pending and writes nothing', async () => {
    const { useCase, transactions, gateway } = setup();
    gateway.charge.mockResolvedValue(err(gatewayError('timeout')));
    expect(await useCase.execute(input)).toEqual(ok(aTransaction()));
    expect(transactions.applyResolution).not.toHaveBeenCalled();
  });

  it('does not charge again when an unclear charge is retried', async () => {
    const { useCase, transactions, gateway } = setup();
    gateway.charge.mockResolvedValue(err(gatewayError('timeout')));
    await useCase.execute(input);
    transactions.findByIdempotencyKey.mockResolvedValue(aTransaction());
    expect(await useCase.execute(input)).toEqual(ok(aTransaction()));
    expect(gateway.charge).toHaveBeenCalledTimes(1);
  });

  it('returns the stored transaction when another request finalized it first', async () => {
    const { useCase, transactions, gateway } = setup();
    gateway.charge.mockResolvedValue(ok({ gatewayTransactionId: 'g1', status: 'DECLINED' }));
    const winner = aTransaction({ status: 'APPROVED', gatewayTransactionId: 'g1' });
    transactions.applyResolution.mockResolvedValue(winner);
    expect(await useCase.execute(input)).toEqual(ok(winner));
  });

  it('refuses to resolve a recorded transaction that is no longer pending', async () => {
    const { useCase, transactions } = setup();
    transactions.createPending.mockResolvedValue(ok(aTransaction({ status: 'APPROVED' })));
    expect(await useCase.execute(input)).toEqual(
      err(invalidStatusTransition('APPROVED', 'APPROVED')),
    );
    expect(transactions.applyResolution).not.toHaveBeenCalled();
  });
});
