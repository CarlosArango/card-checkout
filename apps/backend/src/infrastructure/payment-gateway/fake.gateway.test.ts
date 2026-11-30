import type { ChargeRequest } from '../../domain/payment/payment-gateway.port';
import type { TransactionStatus } from '../../domain/transaction/transaction';
import { chargeRejected, eventRejected, gatewayError } from '../../shared/errors';
import { err, ok } from '../../shared/result';
import { FakePaymentGateway } from './fake.gateway';

const aCharge = (cardToken: string): ChargeRequest => ({
  reference: 'ref-1',
  amountInCents: 1150000,
  currency: 'COP',
  customerEmail: 'ana@example.com',
  cardToken,
  acceptanceToken: 'acc_1',
  personalDataAuthToken: 'auth_1',
  installments: 1,
});

describe('FakePaymentGateway', () => {
  const gateway = new FakePaymentGateway(() => 'id-1');

  it('returns fixed acceptance documents without any request', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    await expect(gateway.getAcceptance()).resolves.toEqual(
      ok({
        terms: { token: 'acc_fake', url: 'https://example.com/terms' },
        personalData: { token: 'auth_fake', url: 'https://example.com/personal-data' },
      }),
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('has no tokenization key and asks for none', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    await expect(gateway.getTokenizationKey()).resolves.toEqual(
      err(gatewayError('the fake gateway has no tokenization key')),
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it.each<[string, TransactionStatus]>([
    ['4242', 'APPROVED'],
    ['1111', 'DECLINED'],
    ['0000', 'ERROR'],
  ])('answers PENDING for last four %s and resolves it to %s', async (last4, final) => {
    const charge = await gateway.charge(aCharge(`tok_fake_${last4}_abc`));

    expect(charge).toEqual(ok({ gatewayTransactionId: `fake_${final}_id-1`, status: 'PENDING' }));
    await expect(gateway.getStatus(`fake_${final}_id-1`)).resolves.toEqual(ok(final));
  });

  it.each(['tok_test_4242_abc', 'tok_fake_424_abc', 'tok_fake_4242_', 'tok_fake_4242'])(
    'rejects the unrecognized token %s',
    async (token) => {
      await expect(gateway.charge(aCharge(token))).resolves.toEqual(
        err(chargeRejected('unrecognized card token')),
      );
    },
  );

  it('rejects every event', async () => {
    await expect(gateway.confirmEvent()).resolves.toEqual(err(eventRejected()));
  });

  it.each(['g1', 'fake_PENDING_id-1', 'fake_APPROVED_'])(
    'rejects the unknown gateway id %s',
    async (id) => {
      await expect(gateway.getStatus(id)).resolves.toEqual(
        err(gatewayError('unknown gateway transaction')),
      );
    },
  );
});
