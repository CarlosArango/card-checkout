import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { dataSourceOf, startTestApp } from '../../../test/app';
import { insertPurchase, resetData } from '../../../test/database';
import { aSignedEvent, EVENTS_SECRET } from '../../../test/events';
import { http } from '../../../test/http';
import { SandboxPaymentGateway } from '../../payment-gateway/sandbox.gateway';
import { SEED_PRODUCTS } from '../../persistence/typeorm/migrations/1795824000001-seed-products';
import { PAYMENT_GATEWAY } from '../tokens';

const product = SEED_PRODUCTS[0]!;
const PRIVATE_KEY = 'prv_test_made_up';

const rejected = {
  statusCode: 401,
  error: 'Unauthorized',
  message: 'The payment event is not genuine',
  code: 'EventRejected',
};

describe('payment events route', () => {
  const fetchGateway = jest.fn<Promise<Response>, Parameters<typeof fetch>>();
  const loggers = (['log', 'warn', 'error', 'debug', 'verbose'] as const).map((level) =>
    jest.spyOn(Logger.prototype, level).mockImplementation(() => undefined),
  );
  let app: INestApplication;
  let dataSource: DataSource;
  let transactionId: string;

  const gatewayConfirms = (data: object = {}, status = 200) =>
    fetchGateway.mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            data: {
              id: 'g1',
              status: 'APPROVED',
              reference: 'ref-1',
              amount_in_cents: 120,
              currency: 'COP',
              ...data,
            },
          }),
          { status },
        ),
      ),
    );

  const post = (event: unknown) =>
    http(app)
      .post('/api/v1/payment-events')
      .send(event as object);

  const state = async () => {
    const [row] = await dataSource.query<
      { status: string; gateway: string | null; delivery: string; stock: number }[]
    >(
      `SELECT t.status, t.gateway_transaction_id AS gateway, d.status AS delivery, p.stock
       FROM transactions t JOIN deliveries d ON d.transaction_id = t.id
       JOIN products p ON p.id = t.product_id WHERE t.id = $1`,
      [transactionId],
    );
    return row!;
  };

  const logged = (): string => JSON.stringify(loggers.map((logger) => logger.mock.calls));

  beforeAll(async () => {
    const gateway = new SandboxPaymentGateway(
      {
        apiUrl: 'https://sandbox.example.co/v1',
        publicKey: 'pub_test_made_up',
        privateKey: PRIVATE_KEY,
        integritySecret: 'test_integrity_made_up',
        eventsSecret: EVENTS_SECRET,
      },
      fetchGateway as typeof fetch,
    );
    app = await startTestApp((builder) =>
      builder.overrideProvider(PAYMENT_GATEWAY).useValue(gateway),
    );
    dataSource = dataSourceOf(app);
  });

  beforeEach(async () => {
    await resetData(dataSource);
    ({ transactionId } = await insertPurchase(dataSource, product.id));
    fetchGateway.mockReset();
    for (const logger of loggers) logger.mockClear();
  });

  afterAll(async () => {
    for (const logger of loggers) logger.mockRestore();
    await app.close();
  });

  const untouched = { status: 'PENDING', gateway: null, delivery: 'PENDING', stock: product.stock };

  it('approves the purchase and answers 200 with an empty body', async () => {
    gatewayConfirms();
    const res = await post(aSignedEvent()).expect(200);
    expect(res.text).toBe('');
    expect(await state()).toEqual({
      ...untouched,
      status: 'APPROVED',
      gateway: 'g1',
      delivery: 'ASSIGNED',
    });
  });

  it('stores the id of a transaction that is still pending', async () => {
    gatewayConfirms({ status: 'PENDING' });
    await post(aSignedEvent()).expect(200);
    expect(await state()).toEqual({ ...untouched, gateway: 'g1' });
  });

  it.each(['one after the other', 'at the same time'])(
    'releases the stock once when a declined event arrives twice, %s',
    async (when) => {
      gatewayConfirms({ status: 'DECLINED' });
      const send = async () => {
        await post(aSignedEvent()).expect(200);
      };
      if (when === 'at the same time') await Promise.all([send(), send()]);
      else {
        await send();
        await send();
      }
      expect(await state()).toEqual({
        status: 'DECLINED',
        gateway: 'g1',
        delivery: 'CANCELLED',
        stock: product.stock + 1,
      });
    },
  );

  it('changes only the purchase the gateway names when the unsigned reference is altered', async () => {
    gatewayConfirms({ reference: 'ref-other' });
    const event = aSignedEvent();
    event.data.transaction.reference = 'ref-1';
    await post(event).expect(200);
    expect(await state()).toEqual(untouched);
  });

  it('answers 200 to a genuine event of another type', async () => {
    const res = await post(aSignedEvent({ overrides: { event: 'token.updated' } })).expect(200);
    expect(res.text).toBe('');
    expect(fetchGateway).not.toHaveBeenCalled();
  });

  it('answers 200 and logs only the purchase id when the amount does not match', async () => {
    gatewayConfirms({ amount_in_cents: 1 });
    await post(aSignedEvent()).expect(200);
    expect(await state()).toEqual(untouched);
    expect(loggers[1]!.mock.calls).toEqual([
      [`Payment event does not match transaction ${transactionId}`],
    ]);
    for (const text of ['ana@example.com', 'g1', EVENTS_SECRET]) {
      expect(logged()).not.toContain(text);
    }
  });

  it('answers 502 without details when the read fails, and changes nothing', async () => {
    gatewayConfirms({}, 500);
    const res = await post(aSignedEvent()).expect(502);
    expect(res.body).toEqual({
      statusCode: 502,
      error: 'Bad Gateway',
      message: 'The payment gateway is not available',
      code: 'GatewayError',
    });
    expect(await state()).toEqual(untouched);
  });

  it('answers 401 to a forged event and leaks nothing', async () => {
    const event = aSignedEvent({ secret: 'test_events_other' });
    const res = await post(event).expect(401);
    expect(res.body).toEqual(rejected);
    for (const text of ['ana@example.com', event.signature.checksum, EVENTS_SECRET, PRIVATE_KEY]) {
      expect(res.text).not.toContain(text);
      expect(logged()).not.toContain(text);
    }
    expect(fetchGateway).not.toHaveBeenCalled();
    expect(await state()).toEqual(untouched);
  });

  it.each<[string, string]>([
    ['an empty object', '{}'],
    ['a list', '[]'],
    [
      'an own __proto__ key',
      JSON.stringify(aSignedEvent()).replace('"data":', '"__proto__":{"a":1},"data0":'),
    ],
    [
      'a __proto__ path',
      JSON.stringify(aSignedEvent({ properties: ['__proto__.constructor.name'] })),
    ],
  ])('answers 401 to %s', async (_, body) => {
    await http(app)
      .post('/api/v1/payment-events')
      .set('Content-Type', 'application/json')
      .send(body)
      .expect(401, rejected);
  });

  it('answers 401 to a request without a body', async () => {
    await http(app).post('/api/v1/payment-events').expect(401, rejected);
  });

  it('answers 400 to a body that is not JSON, without quoting it', async () => {
    const res = await http(app)
      .post('/api/v1/payment-events')
      .set('Content-Type', 'application/json')
      .send('{secret')
      .expect(400);
    expect(res.text).not.toContain('secret');
  });
});

describe('payment events route in fake mode', () => {
  it('answers 401 to every event', async () => {
    const app = await startTestApp();
    await http(app).post('/api/v1/payment-events').send(aSignedEvent()).expect(401, rejected);
    await app.close();
  });
});
