import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { CreateTransactionRequest, TransactionResponse } from '@card-checkout/contracts';
import type { DataSource } from 'typeorm';
import { ok } from '../../../shared/result';
import { dataSourceOf, startTestApp } from '../../../test/app';
import { resetData } from '../../../test/database';
import { fees, mockGateway } from '../../../test/fakes';
import { http } from '../../../test/http';
import { SEED_PRODUCTS } from '../../persistence/typeorm/migrations/1795824000001-seed-products';
import { PAYMENT_GATEWAY } from '../tokens';

const product = SEED_PRODUCTS[0]!;
const token = 'tok_test_7f3a9c1e5b';

const aRequest = (overrides: Partial<CreateTransactionRequest> = {}): CreateTransactionRequest => ({
  productId: product.id,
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
  card: { token, brand: 'VISA', last4: '4242' },
  acceptanceToken: 'acc_test_example',
  personalDataAuthToken: 'auth_test_example',
  installments: 1,
  ...overrides,
});

const stockOf = async (dataSource: DataSource): Promise<number> => {
  const [row] = await dataSource.query<{ stock: number }[]>(
    'SELECT stock FROM products WHERE id = $1',
    [product.id],
  );
  return row!.stock;
};

const countTransactions = async (dataSource: DataSource): Promise<number> => {
  const [row] = await dataSource.query<{ n: number }[]>(
    'SELECT count(*)::int AS n FROM transactions',
  );
  return row!.n;
};

const storedText = async (dataSource: DataSource): Promise<string> => {
  const rows = await dataSource.query<{ row: string }[]>(
    `SELECT row_to_json(t)::text AS row FROM transactions t
     UNION ALL SELECT row_to_json(c)::text FROM customers c
     UNION ALL SELECT row_to_json(d)::text FROM deliveries d`,
  );
  return rows.map((r) => r.row).join('\n');
};

describe('transaction routes', () => {
  const gateway = mockGateway();
  let app: INestApplication;
  let dataSource: DataSource;

  const post = (body: unknown, key: string | null = randomUUID()) => {
    const req = http(app).post('/api/v1/transactions');
    return (key === null ? req : req.set('Idempotency-Key', key)).send(body as object);
  };

  const created = async (body: unknown, key?: string): Promise<TransactionResponse> =>
    (await post(body, key).expect(201)).body as TransactionResponse;

  beforeAll(async () => {
    app = await startTestApp((builder) =>
      builder.overrideProvider(PAYMENT_GATEWAY).useValue(gateway),
    );
    dataSource = dataSourceOf(app);
  });

  beforeEach(async () => {
    await resetData(dataSource);
    gateway.charge.mockReset();
    gateway.getStatus.mockReset();
    gateway.charge.mockResolvedValue(ok({ gatewayTransactionId: 'g1', status: 'APPROVED' }));
  });

  afterAll(() => app.close());

  describe('POST /transactions', () => {
    it('records an approved purchase without keeping the card token', async () => {
      const body = await created(aRequest());

      expect(body).toEqual({
        id: expect.any(String) as string,
        reference: expect.any(String) as string,
        status: 'APPROVED',
        productId: product.id,
        customerId: expect.any(String) as string,
        deliveryId: expect.any(String) as string,
        quantity: 1,
        amountInCents: product.priceInCents,
        baseFeeInCents: fees.baseFeeInCents,
        deliveryFeeInCents: fees.deliveryFeeInCents,
        totalInCents: product.priceInCents + fees.baseFeeInCents + fees.deliveryFeeInCents,
        cardBrand: 'VISA',
        cardLast4: '4242',
      });
      expect(gateway.charge).toHaveBeenCalledWith(expect.objectContaining({ cardToken: token }));
      expect(JSON.stringify(body)).not.toContain(token);
      expect(await storedText(dataSource)).not.toContain(token);
      expect(await stockOf(dataSource)).toBe(product.stock - 1);
    });

    it('returns the first purchase to an overlapping retry that finds no stock left', async () => {
      await dataSource.query('UPDATE products SET stock = 1 WHERE id = $1', [product.id]);
      const key = randomUUID();
      // Holding the product row keeps both requests past their key lookup before either records.
      const lock = dataSource.createQueryRunner();
      await lock.startTransaction();
      await lock.query('SELECT 1 FROM products WHERE id = $1 FOR UPDATE', [product.id]);
      const requests = Promise.all([created(aRequest(), key), created(aRequest(), key)]);
      // Not read through the lock's transaction, where PostgreSQL would cache the first answer.
      for (let tries = 0, waiting = 0; waiting < 2 && tries < 100; tries++) {
        await new Promise((resolve) => setTimeout(resolve, 20));
        const [row] = await dataSource.query<[{ n: number }]>(
          `SELECT count(*)::int AS n FROM pg_stat_activity
           WHERE datname = current_database() AND wait_event_type = 'Lock'`,
        );
        waiting = row.n;
      }
      await lock.commitTransaction();
      await lock.release();

      const [first, second] = await requests;
      expect(second.id).toBe(first.id);
      expect(gateway.charge).toHaveBeenCalledTimes(1);
      expect(await countTransactions(dataSource)).toBe(1);
      expect(await stockOf(dataSource)).toBe(0);
    });

    it('returns the existing transaction for a retried idempotency key', async () => {
      const key = randomUUID();
      const first = await created(aRequest(), key);
      const second = await created(aRequest(), key);

      expect(second).toEqual(first);
      expect(gateway.charge).toHaveBeenCalledTimes(1);
      expect(await stockOf(dataSource)).toBe(product.stock - 1);
    });

    it('answers 409 when the product is out of stock', async () => {
      await dataSource.query('UPDATE products SET stock = 0 WHERE id = $1', [product.id]);
      const res = await post(aRequest()).expect(409);
      expect(res.body).toMatchObject({ statusCode: 409, code: 'InsufficientStock' });
      expect(gateway.charge).not.toHaveBeenCalled();
    });

    it('answers 404 for an unknown product', async () => {
      const res = await post(
        aRequest({ productId: '00000000-0000-4000-8000-000000000000' }),
      ).expect(404);
      expect(res.body).toMatchObject({ code: 'ProductNotFound' });
    });

    it('records the same customer for emails differing only in casing and spaces', async () => {
      const first = await created(
        aRequest({ customer: { ...aRequest().customer, email: '  Ana@Example.COM ' } }),
      );
      const second = await created(aRequest());
      expect(second.customerId).toBe(first.customerId);
    });

    it.each<[string, string | null]>([
      ['missing', null],
      ['not a UUID', 'key-1'],
    ])('answers 400 when the idempotency key is %s', async (_, key) => {
      const res = await post(aRequest(), key).expect(400);
      expect(res.body).toMatchObject({ message: 'Idempotency-Key header must be a UUID' });
      expect(await countTransactions(dataSource)).toBe(0);
    });

    it.each<[string, unknown]>([
      ['an unknown field', { ...aRequest(), discount: 100 }],
      [
        'a card number',
        { ...aRequest(), card: { ...aRequest().card, number: '4242424242424242' } },
      ],
      ['a CVC', { ...aRequest(), card: { ...aRequest().card, cvc: '123' } }],
      ['a quantity of 2', aRequest({ quantity: 2 })],
      ['a last four of 3 digits', aRequest({ card: { ...aRequest().card, last4: '424' } })],
      ['installments of 0', aRequest({ installments: 0 })],
      ['an invalid email', aRequest({ customer: { ...aRequest().customer, email: 'nope' } })],
      ['no delivery', { ...aRequest(), delivery: undefined }],
      ['an empty city', aRequest({ delivery: { ...aRequest().delivery, city: '' } })],
      ['an empty card token', aRequest({ card: { ...aRequest().card, token: '' } })],
      ['no personal-data authorization token', { ...aRequest(), personalDataAuthToken: undefined }],
      ['a non-string email', { ...aRequest(), customer: { ...aRequest().customer, email: 42 } }],
    ])('answers 400 for %s without echoing the token', async (_, body) => {
      const res = await post(body).expect(400);
      expect(JSON.stringify(res.body)).not.toContain(token);
      expect(await countTransactions(dataSource)).toBe(0);
      expect(gateway.charge).not.toHaveBeenCalled();
    });
    it('answers 400 for malformed JSON without quoting the body', async () => {
      const res = await http(app)
        .post('/api/v1/transactions')
        .set('Idempotency-Key', randomUUID())
        .set('Content-Type', 'application/json')
        .send(`{"card":{"token":${token}}}`)
        .expect(400);
      expect(res.body).toEqual({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Request body is not valid JSON',
      });
    });
  });

  describe('GET /transactions/:id', () => {
    it('returns a recorded transaction', async () => {
      const body = await created(aRequest());
      await http(app).get(`/api/v1/transactions/${body.id}`).expect(200, body);
    });

    it('answers 404 for an unknown transaction', async () => {
      const res = await http(app)
        .get('/api/v1/transactions/00000000-0000-4000-8000-000000000000')
        .expect(404);
      expect(res.body).toMatchObject({ code: 'TransactionNotFound' });
    });

    it('answers 400 for a malformed id', async () => {
      await http(app).get('/api/v1/transactions/nope').expect(400);
    });
  });
});

describe('transaction routes with the fake gateway', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await startTestApp();
  });

  beforeEach(() => resetData(dataSourceOf(app)));

  afterAll(() => app.close());

  const purchaseWith = async (last4: string): Promise<TransactionResponse> =>
    (
      await http(app)
        .post('/api/v1/transactions')
        .set('Idempotency-Key', randomUUID())
        .send(aRequest({ card: { token: `tok_fake_${last4}_x1`, brand: 'VISA', last4 } }))
        .expect(201)
    ).body as TransactionResponse;

  const statusOf = async (id: string): Promise<TransactionResponse> =>
    (await http(app).get(`/api/v1/transactions/${id}`).expect(200)).body as TransactionResponse;

  it('answers PENDING, then APPROVED on the first status read, keeping the stock sold', async () => {
    const purchase = await purchaseWith('4242');

    expect(purchase.status).toBe('PENDING');
    expect(await statusOf(purchase.id)).toMatchObject({ status: 'APPROVED' });
    expect(await stockOf(dataSourceOf(app))).toBe(product.stock - 1);
  });

  it('ends a declined card as DECLINED and releases the stock', async () => {
    const purchase = await purchaseWith('1111');

    expect(await statusOf(purchase.id)).toMatchObject({ status: 'DECLINED' });
    expect(await stockOf(dataSourceOf(app))).toBe(product.stock);
  });
});
