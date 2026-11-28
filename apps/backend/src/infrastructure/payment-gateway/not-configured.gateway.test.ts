import type { PaymentGateway } from '../../domain/payment/payment-gateway.port';
import { gatewayError } from '../../shared/errors';
import { err } from '../../shared/result';
import { NotConfiguredPaymentGateway } from './not-configured.gateway';

describe('NotConfiguredPaymentGateway', () => {
  const gateway: PaymentGateway = new NotConfiguredPaymentGateway();
  const notConfigured = err(gatewayError('payment gateway not configured'));

  it('fails every charge', async () => {
    await expect(
      gateway.charge({
        reference: 'ref-1',
        amountInCents: 100,
        currency: 'COP',
        customerEmail: 'ana@example.com',
        cardToken: 'tok_test_example',
        acceptanceToken: 'acc_test_example',
        installments: 1,
      }),
    ).resolves.toEqual(notConfigured);
  });

  it('fails every status query', async () => {
    await expect(gateway.getStatus('g1')).resolves.toEqual(notConfigured);
  });
});
