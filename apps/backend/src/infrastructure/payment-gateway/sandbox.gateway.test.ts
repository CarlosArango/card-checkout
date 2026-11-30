import { createHash } from 'node:crypto';
import type { ChargeRequest } from '../../domain/payment/payment-gateway.port';
import type { TransactionStatus } from '../../domain/transaction/transaction';
import { chargeRejected, eventRejected, gatewayError } from '../../shared/errors';
import { err, ok } from '../../shared/result';
import { aSignedEvent, EVENTS_SECRET } from '../../test/events';
import { anAcceptance } from '../../test/fakes';
import { integritySignature, REQUEST_TIMEOUT_MS, SandboxPaymentGateway } from './sandbox.gateway';

const settings = {
  apiUrl: 'https://sandbox.example.co/v1',
  publicKey: 'pub_test_merchant',
  privateKey: 'prv_test_secret',
  integritySecret: 'test_integrity_secret',
  eventsSecret: EVENTS_SECRET,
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

const secrets = [
  aCharge.cardToken,
  settings.privateKey,
  settings.integritySecret,
  settings.eventsSecret,
];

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

  describe('getTokenizationKey', () => {
    const answer = (publicKey?: unknown) => json(200, { data: { publicKey } });

    it('reads the key with the public key and returns it unchanged', async () => {
      const key = '-----BEGIN PUBLIC KEY----- AAAA BBBB -----END PUBLIC KEY-----';
      const { http, gateway } = gatewayAnswering(answer(key));

      await expect(gateway.getTokenizationKey()).resolves.toEqual(ok(key));

      expect(http).toHaveBeenCalledTimes(1);
      const [url, init] = http.mock.calls[0]!;
      expect(url).toBe('https://sandbox.example.co/v1/tokens/keys/tokenization');
      expect(init?.headers).toEqual({ Authorization: 'Bearer pub_test_merchant' });
      expect(init?.signal).toBeInstanceOf(AbortSignal);
    });

    it('accepts a key of 4096 characters', async () => {
      const key = 'a'.repeat(4096);
      const { gateway } = gatewayAnswering(answer(key));
      await expect(gateway.getTokenizationKey()).resolves.toEqual(ok(key));
    });

    const unexpected = 'tokenization key read answered unexpectedly';
    const unreachable = 'tokenization key read failed: gateway unreachable or timed out';
    it.each<[string, Response | Error, string]>([
      ['a network failure', new TypeError('fetch failed'), unreachable],
      ['a timeout', new DOMException('timed out', 'TimeoutError'), unreachable],
      ['a 401', json(401, { error: 'secret' }), 'tokenization key read rejected (401)'],
      ['a 500', json(500, { error: 'secret' }), 'tokenization key read rejected (500)'],
      ['a missing key', answer(), unexpected],
      ['an empty key', answer(''), unexpected],
      ['a key that is not text', answer(['a']), unexpected],
      ['a long key', answer('a'.repeat(4097)), unexpected],
      ['a body without data', json(200, null), unexpected],
      ['a body that is not JSON', new Response('oops'), unexpected],
    ])('turns %s into a gateway error without content', async (_, reply, reason) => {
      const { gateway } = gatewayAnswering(reply);
      await expect(gateway.getTokenizationKey()).resolves.toEqual(err(gatewayError(reason)));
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

    it.each(['REJECTED', 'constructor'])(
      'keeps the id of a charge with status %s',
      async (status) => {
        const { gateway } = gatewayAnswering(json(201, { data: { id: 'g1', status } }));

        await expect(gateway.charge(aCharge)).resolves.toEqual(
          ok({ gatewayTransactionId: 'g1', status: 'PENDING' }),
        );
      },
    );

    it.each([400, 401, 422, 499])('is rejected by a %i, without secrets', async (status) => {
      const { gateway } = gatewayAnswering(json(status, { error: aCharge.cardToken }));

      const result = await gateway.charge(aCharge);

      expect(result).toEqual(err(chargeRejected(`charge rejected (${status})`)));
      for (const secret of secrets) expect(JSON.stringify(result)).not.toContain(secret);
    });

    it.each<[string, Response | Error, string]>([
      ['a 408', json(408, { error: aCharge.cardToken }), 'charge rejected (408)'],
      ['a 500', json(500, { error: aCharge.cardToken }), 'charge rejected (500)'],
      ['a 503', json(503, { error: aCharge.cardToken }), 'charge rejected (503)'],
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

  describe('confirmEvent', () => {
    const transaction = {
      id: 'g1',
      status: 'APPROVED',
      reference: 'ref-1',
      amount_in_cents: 1150000,
      currency: 'COP',
    };
    const confirmed = {
      gatewayTransactionId: 'g1',
      status: 'APPROVED',
      reference: 'ref-1',
      amountInCents: 1150000,
      currency: 'COP',
    };
    const answering = (data: object = {}) =>
      gatewayAnswering(json(200, { data: { ...transaction, ...data } }));

    it('reads the transaction of a genuine event back with the private key', async () => {
      const { http, gateway } = answering();

      await expect(gateway.confirmEvent(aSignedEvent())).resolves.toEqual(ok(confirmed));

      expect(http).toHaveBeenCalledTimes(1);
      const [url, init] = http.mock.calls[0]!;
      expect(url).toBe('https://sandbox.example.co/v1/transactions/g1');
      expect(init?.method).toBe('GET');
      expect(init?.headers).toMatchObject({ Authorization: 'Bearer prv_test_secret' });
    });

    it('accepts an upper case checksum', async () => {
      const { signature, ...event } = aSignedEvent();
      const upper = { ...signature, checksum: signature.checksum.toUpperCase() };
      const { gateway } = answering();
      await expect(gateway.confirmEvent({ ...event, signature: upper })).resolves.toEqual(
        ok(confirmed),
      );
    });

    it.each([
      [['transaction.amount_in_cents', 'transaction.status', 'transaction.id']],
      [['transaction.id', 'transaction.reference']],
    ])('accepts an event that signs %j', async (properties) => {
      const { gateway } = answering();
      await expect(gateway.confirmEvent(aSignedEvent({ properties }))).resolves.toEqual(
        ok(confirmed),
      );
    });

    it('takes everything from the gateway and nothing from the event', async () => {
      const data = { transaction: { id: 'g1', status: 'APPROVED', reference: 'ref-other' } };
      const { gateway } = answering({ status: 'DECLINED', amount_in_cents: 5, currency: 'USD' });
      await expect(
        gateway.confirmEvent(aSignedEvent({ data, properties: ['transaction.id'] })),
      ).resolves.toEqual(
        ok({ ...confirmed, status: 'DECLINED', amountInCents: 5, currency: 'USD' }),
      );
    });

    it('has nothing to confirm in a genuine event of another type', async () => {
      const { http, gateway } = answering();
      const event = aSignedEvent({
        properties: ['transaction.status'],
        overrides: { event: 'token.updated' },
      });
      await expect(gateway.confirmEvent(event)).resolves.toEqual(ok(null));
      expect(http).not.toHaveBeenCalled();
    });

    const signed = aSignedEvent();
    const tampered = { transaction: { ...signed.data.transaction, status: 'DECLINED' } };
    const signature = (overrides: object) => ({
      ...signed,
      signature: { ...signed.signature, ...overrides },
    });
    it.each<[string, unknown]>([
      ['a changed signed value', { ...signed, data: tampered }],
      ['a changed timestamp', { ...signed, timestamp: signed.timestamp + 1 }],
      ['a changed checksum', signature({ checksum: 'a'.repeat(64) })],
      ['a short checksum', signature({ checksum: 'abc' })],
      ['a long checksum', signature({ checksum: `${signed.signature.checksum}00` })],
      ['a checksum that is not text', signature({ checksum: 1 })],
      ['another secret', aSignedEvent({ secret: 'test_events_other' })],
      ['another environment', { ...signed, environment: 'prod' }],
      ['no data', { ...signed, data: undefined }],
      ['no signature', { ...signed, signature: undefined }],
      ['no timestamp', { ...signed, timestamp: undefined }],
      ['a timestamp that is not an integer', { ...signed, timestamp: String(signed.timestamp) }],
      ['no checksum', signature({ checksum: undefined })],
      ['no signed properties', signature({ properties: [] })],
      ['properties that are not a list', signature({ properties: 'transaction.id' })],
      ['a property that is not text', signature({ properties: [1] })],
      ['a property that does not exist', aSignedEvent({ properties: ['transaction.nope'] })],
      ['a property that is an object', aSignedEvent({ properties: ['transaction'] })],
      ['an inherited property', aSignedEvent({ properties: ['transaction.constructor.name'] })],
      [
        'a __proto__ path',
        aSignedEvent({ properties: ['transaction.__proto__.constructor.name'] }),
      ],
      ['an unsigned transaction id', aSignedEvent({ properties: ['transaction.status'] })],
      [
        'an id that is not text',
        aSignedEvent({ data: { transaction: { id: 1 } }, properties: ['transaction.id'] }),
      ],
      [
        'an empty id',
        aSignedEvent({ data: { transaction: { id: '' } }, properties: ['transaction.id'] }),
      ],
      [
        'no signed properties in another type of event',
        aSignedEvent({ properties: [], overrides: { event: 'token.updated' } }),
      ],
      [
        'an object next to the signed id',
        aSignedEvent({ properties: ['transaction.id', 'transaction'] }),
      ],
      [
        'an inherited value next to the signed id',
        aSignedEvent({
          data: {
            transaction: Object.assign(Object.create({ extra: 'x' }) as object, { id: 'g1' }),
          },
          properties: ['transaction.id', 'transaction.extra'],
        }),
      ],
      ['null', null],
      ['undefined', undefined],
      ['text', 'event'],
      ['a list', []],
    ])('rejects %s without calling the gateway', async (_, event) => {
      const { http, gateway } = answering();
      await expect(gateway.confirmEvent(event)).resolves.toEqual(err(eventRejected()));
      expect(http).not.toHaveBeenCalled();
    });

    const unexpected = 'event read answered unexpectedly';
    const read = (data: object) => json(200, { data: { ...transaction, ...data } });
    it.each<[string, Response | Error, string]>([
      [
        'a network failure',
        new TypeError('fetch failed'),
        'event read failed: gateway unreachable or timed out',
      ],
      ['a 404', json(404, { error: settings.privateKey }), 'event read rejected (404)'],
      ['another id', read({ id: 'g2' }), unexpected],
      ['no reference', read({ reference: undefined }), unexpected],
      ['an amount that is not an integer', read({ amount_in_cents: '1150000' }), unexpected],
      ['no currency', read({ currency: undefined }), unexpected],
      ['an unknown status', read({ status: 'REJECTED' }), 'unknown gateway status'],
    ])('turns %s in the read into a gateway error without secrets', async (_, answer, reason) => {
      const { gateway } = gatewayAnswering(answer);
      const result = await gateway.confirmEvent(aSignedEvent());
      expect(result).toEqual(err(gatewayError(reason)));
      for (const secret of secrets) expect(JSON.stringify(result)).not.toContain(secret);
    });
  });
});
