import { createHash } from 'node:crypto';
import type { ChargeRequest } from '../../domain/payment/payment-gateway.port';
import type { TransactionStatus } from '../../domain/transaction/transaction';
import { gatewayError } from '../../shared/errors';
import { err, ok } from '../../shared/result';
import { anAcceptance } from '../../test/fakes';
import { integritySignature, REQUEST_TIMEOUT_MS, SandboxPaymentGateway } from './sandbox.gateway';

const settings = {
  apiUrl: 'https://sandbox.example.co/v1',
  publicKey: 'pub_test_merchant',
  privateKey: 'prv_test_secret',
  integritySecret: 'test_integrity_secret',
};

const aCharge: ChargeRequest = {
  reference: 'ref-1',
  amountInCents: 1150000,
  currency: 'COP',
  customerEmail: 'ana@example.com',
  cardToken: 'tok_test_card',
  acceptanceToken: 'acc_1',
  personalDataAuthToken: 'auth_1',
  installments: 2,
};

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const gatewayAnswering = (answer: Response | Error) => {
  const http = jest.fn<Promise<Response>, Parameters<typeof fetch>>(() =>
    answer instanceof Response ? Promise.resolve(answer) : Promise.reject(answer),
  );
  return { http, gateway: new SandboxPaymentGateway(settings, http as typeof fetch) };
};

const secrets = [aCharge.cardToken, settings.privateKey, settings.integritySecret];

describe('integritySignature', () => {
  it('is the SHA-256 hex of reference, amount, currency and secret in that order', () => {
    expect(integritySignature('ref-1', 1150000, 'COP', 'secret')).toBe(
      createHash('sha256').update('ref-11150000COPsecret').digest('hex'),
    );
  });
});

describe('SandboxPaymentGateway', () => {
  describe('getAcceptance', () => {
    const merchant = (terms: object = {}, personalData: object = {}) => ({
      data: {
        presigned_acceptance: {
          acceptance_token: 'acc_1',
          permalink: 'https://example.com/terms.pdf',
          ...terms,
        },
        presigned_personal_data_auth: {
          acceptance_token: 'auth_1',
          permalink: 'https://example.com/personal-data.pdf',
          ...personalData,
        },
      },
    });

    it('reads both documents with the public key and never the private one', async () => {
      const { http, gateway } = gatewayAnswering(json(200, merchant()));

      await expect(gateway.getAcceptance()).resolves.toEqual(ok(anAcceptance()));

      expect(http).toHaveBeenCalledTimes(1);
      const [url, init] = http.mock.calls[0]!;
      expect(url).toBe('https://sandbox.example.co/v1/merchants/info');
      expect(init?.headers).toEqual({ 'x-merchant-public-key': 'pub_test_merchant' });
      expect(init?.signal).toBeInstanceOf(AbortSignal);
    });

    it('accepts a token of 512 characters', async () => {
      const token = 'a'.repeat(512);
      const { gateway } = gatewayAnswering(json(200, merchant({ acceptance_token: token })));
      await expect(gateway.getAcceptance()).resolves.toMatchObject({
        value: { terms: { token } },
      });
    });

    const unexpected = 'acceptance read answered unexpectedly';
    const unreachable = 'acceptance read failed: gateway unreachable or timed out';
    it.each<[string, Response | Error, string]>([
      ['a network failure', new TypeError('fetch failed'), unreachable],
      ['a timeout', new DOMException('timed out', 'TimeoutError'), unreachable],
      ['a 401', json(401, { error: settings.publicKey }), 'acceptance read rejected (401)'],
      ['a 422', json(422, { error: settings.publicKey }), 'acceptance read rejected (422)'],
      ['a missing document', json(200, { data: { presigned_acceptance: {} } }), unexpected],
      ['a missing token', json(200, merchant({ acceptance_token: undefined })), unexpected],
      ['an empty token', json(200, merchant({}, { acceptance_token: '' })), unexpected],
      ['a long token', json(200, merchant({ acceptance_token: 'a'.repeat(513) })), unexpected],
      ['an http link', json(200, merchant({}, { permalink: 'http://example.com' })), unexpected],
      ['a broken link', json(200, merchant({ permalink: 'terms.pdf' })), unexpected],
      ['a missing link', json(200, merchant({ permalink: undefined })), unexpected],
      ['a body that is not JSON', new Response('oops'), unexpected],
    ])('turns %s into a gateway error without content', async (_, answer, reason) => {
      const { gateway } = gatewayAnswering(answer);
      await expect(gateway.getAcceptance()).resolves.toEqual(err(gatewayError(reason)));
    });
  });

  describe('charge', () => {
    it('sends one signed request authenticated with the private key', async () => {
      const { http, gateway } = gatewayAnswering(
        json(201, { data: { id: 'g1', status: 'PENDING' } }),
      );

      await gateway.charge(aCharge);

      expect(http).toHaveBeenCalledTimes(1);
      const [url, init] = http.mock.calls[0]!;
      expect(url).toBe('https://sandbox.example.co/v1/transactions');
      expect(init?.method).toBe('POST');
      expect(init?.headers).toEqual({
        Authorization: 'Bearer prv_test_secret',
        'Content-Type': 'application/json',
      });
      expect(init?.signal).toBeInstanceOf(AbortSignal);
      expect(JSON.parse(init?.body as string)).toEqual({
        amount_in_cents: 1150000,
        currency: 'COP',
        customer_email: 'ana@example.com',
        reference: 'ref-1',
        signature: integritySignature('ref-1', 1150000, 'COP', 'test_integrity_secret'),
        acceptance_token: 'acc_1',
        accept_personal_auth: 'auth_1',
        payment_method: { type: 'CARD', token: 'tok_test_card', installments: 2 },
      });
    });

    it('times requests out after 10 seconds', async () => {
      const timeout = jest.spyOn(AbortSignal, 'timeout');
      const { gateway } = gatewayAnswering(json(201, { data: { id: 'g1', status: 'PENDING' } }));

      await gateway.charge(aCharge);

      expect(timeout).toHaveBeenCalledWith(REQUEST_TIMEOUT_MS);
      expect(REQUEST_TIMEOUT_MS).toBe(10_000);
      timeout.mockRestore();
    });

    it('returns the gateway id and status of an accepted charge', async () => {
      const { gateway } = gatewayAnswering(json(201, { data: { id: 'g1', status: 'PENDING' } }));

      await expect(gateway.charge(aCharge)).resolves.toEqual(
        ok({ gatewayTransactionId: 'g1', status: 'PENDING' }),
      );
    });

    it.each<[string, Response | Error, string]>([
      [
        'a rejected request',
        json(422, { error: { messages: { token: [aCharge.cardToken] } } }),
        'charge rejected (422)',
      ],
      [
        'a network failure',
        new TypeError('fetch failed'),
        'charge failed: gateway unreachable or timed out',
      ],
      [
        'a timeout',
        new DOMException('timed out', 'TimeoutError'),
        'charge failed: gateway unreachable or timed out',
      ],
      [
        'a body without id',
        json(201, { data: { status: 'PENDING' } }),
        'charge answered unexpectedly',
      ],
      [
        'a body that is not JSON',
        new Response('oops', { status: 201 }),
        'charge answered unexpectedly',
      ],
      [
        'an unknown status',
        json(201, { data: { id: 'g1', status: 'REJECTED' } }),
        'unknown gateway status',
      ],
    ])('turns %s into a gateway error without secrets', async (_, answer, reason) => {
      const { gateway } = gatewayAnswering(answer);

      const result = await gateway.charge(aCharge);

      expect(result).toEqual(err(gatewayError(reason)));
      for (const secret of secrets) expect(JSON.stringify(result)).not.toContain(secret);
    });
  });

  describe('getStatus', () => {
    it.each<[string, TransactionStatus]>([
      ['PENDING', 'PENDING'],
      ['APPROVED', 'APPROVED'],
      ['DECLINED', 'DECLINED'],
      ['VOIDED', 'DECLINED'],
      ['ERROR', 'ERROR'],
    ])('maps the gateway status %s to %s', async (gatewayStatus, status) => {
      const { http, gateway } = gatewayAnswering(
        json(200, { data: { id: 'g/1', status: gatewayStatus } }),
      );

      await expect(gateway.getStatus('g/1')).resolves.toEqual(ok(status));
      const [url, init] = http.mock.calls[0]!;
      expect(url).toBe('https://sandbox.example.co/v1/transactions/g%2F1');
      expect(init?.method).toBe('GET');
      expect(init?.headers).toMatchObject({ Authorization: 'Bearer prv_test_secret' });
    });

    it.each<[string, Response | Error, string]>([
      [
        'an unknown status',
        json(200, { data: { id: 'g1', status: 'REJECTED' } }),
        'unknown gateway status',
      ],
      ['a 404', json(404, { error: { type: 'NOT_FOUND_ERROR' } }), 'status read rejected (404)'],
      [
        'a network failure',
        new TypeError('fetch failed'),
        'status read failed: gateway unreachable or timed out',
      ],
      ['a body without data', json(200, {}), 'status read answered unexpectedly'],
    ])('turns %s into a gateway error', async (_, answer, reason) => {
      const { gateway } = gatewayAnswering(answer);

      await expect(gateway.getStatus('g1')).resolves.toEqual(err(gatewayError(reason)));
    });
  });
});
