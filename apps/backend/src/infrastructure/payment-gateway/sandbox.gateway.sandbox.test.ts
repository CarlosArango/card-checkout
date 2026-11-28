import { randomUUID } from 'node:crypto';
import type { TransactionStatus } from '../../domain/transaction/transaction';
import { loadConfig } from '../http/config';
import { SandboxPaymentGateway } from './sandbox.gateway';

// Live check against the gateway sandbox. Opt-in: `pnpm --filter @card-checkout/backend test:sandbox`.
const enabled = process.env.PAYMENT_SANDBOX_TESTS === '1';
const live = enabled ? describe : describe.skip;

const sandboxSettings = () => {
  const { paymentGateway } = loadConfig({ ...process.env, PAYMENT_GATEWAY: 'sandbox' });
  if (paymentGateway.kind !== 'sandbox') throw new Error('sandbox settings expected');
  return paymentGateway;
};

type Data<T> = { data: T };

const getJson = async <T>(response: Response): Promise<T> => {
  if (!response.ok) throw new Error(`sandbox answered ${response.status}`);
  return (await response.json()) as T;
};

live('SandboxPaymentGateway against the live sandbox', () => {
  jest.setTimeout(60_000);

  const settings = enabled ? sandboxSettings() : undefined;

  const acceptanceTokens = async () => {
    const merchant = await getJson<
      Data<{
        presigned_acceptance: { acceptance_token: string };
        presigned_personal_data_auth: { acceptance_token: string };
      }>
    >(
      await fetch(`${settings!.apiUrl}/merchants/info`, {
        headers: { 'x-merchant-public-key': settings!.publicKey },
      }),
    );
    return {
      acceptanceToken: merchant.data.presigned_acceptance.acceptance_token,
      personalDataAuthToken: merchant.data.presigned_personal_data_auth.acceptance_token,
    };
  };

  // The gateway's published sandbox test cards; they are not real card data.
  const tokenize = async (number: string): Promise<string> => {
    const token = await getJson<Data<{ id: string }>>(
      await fetch(`${settings!.apiUrl}/tokens/cards`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${settings!.publicKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          number,
          cvc: '123',
          exp_month: '12',
          exp_year: String((new Date().getFullYear() + 2) % 100),
          card_holder: 'Sandbox Test',
        }),
      }),
    );
    return token.data.id;
  };

  const finalStatus = async (
    gateway: SandboxPaymentGateway,
    id: string,
  ): Promise<TransactionStatus> => {
    for (let attempt = 0; attempt < 15; attempt += 1) {
      const status = await gateway.getStatus(id);
      if (!status.ok) throw new Error(status.error.reason);
      if (status.value !== 'PENDING') return status.value;
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
    return 'PENDING';
  };

  it.each<[string, TransactionStatus]>([
    ['4242424242424242', 'APPROVED'],
    ['4111111111111111', 'DECLINED'],
  ])('charges test card %s and ends %s', async (card, expected) => {
    const gateway = new SandboxPaymentGateway(settings!);
    const charge = await gateway.charge({
      reference: `sandbox-test-${randomUUID()}`,
      amountInCents: 1150000,
      currency: 'COP',
      customerEmail: 'sandbox-test@example.com',
      cardToken: await tokenize(card),
      ...(await acceptanceTokens()),
      installments: 1,
    });

    if (!charge.ok) throw new Error(charge.error.reason);
    await expect(finalStatus(gateway, charge.value.gatewayTransactionId)).resolves.toBe(expected);
  });
});
