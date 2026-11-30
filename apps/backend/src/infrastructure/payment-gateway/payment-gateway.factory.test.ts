import { FakePaymentGateway } from './fake.gateway';
import { paymentGatewayFor } from './payment-gateway.factory';
import { SandboxPaymentGateway } from './sandbox.gateway';

describe('paymentGatewayFor', () => {
  it('builds the fake gateway by default', () => {
    expect(paymentGatewayFor({ kind: 'fake' })).toBeInstanceOf(FakePaymentGateway);
  });

  it('builds the sandbox adapter when the sandbox is selected', () => {
    const gateway = paymentGatewayFor({
      kind: 'sandbox',
      apiUrl: 'https://sandbox.example.co/v1',
      publicKey: 'pub_test_a',
      privateKey: 'prv_test_a',
      integritySecret: 'test_integrity_a',
      eventsSecret: 'test_events_a',
    });
    expect(gateway).toBeInstanceOf(SandboxPaymentGateway);
  });

  it('uses the real fetch by default', async () => {
    const fetchSpy = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ data: { id: 'g1', status: 'APPROVED' } })));
    const gateway = paymentGatewayFor({
      kind: 'sandbox',
      apiUrl: 'https://sandbox.example.co/v1',
      publicKey: 'pub_test_a',
      privateKey: 'prv_test_a',
      integritySecret: 'test_integrity_a',
      eventsSecret: 'test_events_a',
    });

    await expect(gateway.getStatus('g1')).resolves.toEqual({ ok: true, value: 'APPROVED' });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    fetchSpy.mockRestore();
  });
});
