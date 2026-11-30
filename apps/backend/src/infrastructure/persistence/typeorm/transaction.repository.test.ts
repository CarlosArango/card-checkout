import type { DataSource } from 'typeorm';
import type { GatewayOutcome, Transaction } from '../../../domain/transaction/transaction';
import { resolveTransaction } from '../../../domain/transaction/transaction';
import type { PurchaseDraft } from '../../../domain/transaction/transaction-repository.port';
import { idempotencyKeyTaken, insufficientStock, productNotFound } from '../../../shared/errors';
import { err } from '../../../shared/result';
import { openTestDataSource, resetData } from '../../../test/database';
import { isUuid } from './find-by-uuid';
import { SEED_PRODUCTS } from './migrations/1795824000001-seed-products';
import { TypeOrmTransactionRepository } from './transaction.repository';

const product = SEED_PRODUCTS[0]!;
const missingId = '00000000-0000-4000-8000-000000000000';

const aDraft = (overrides: Partial<PurchaseDraft> = {}): PurchaseDraft => ({
  reference: 'ref-1',
  idempotencyKey: 'key-1',
  productId: product.id,
  quantity: 2,
  totals: {
    amountInCents: product.priceInCents * 2,
    baseFeeInCents: 250000,
    deliveryFeeInCents: 800000,
    totalInCents: product.priceInCents * 2 + 1050000,
  },
  customer: { email: 'ana@example.com', fullName: 'Ana Gómez', phone: '3001234567' },
  delivery: {
    recipientName: 'Ana Gómez',
    phone: '3001234567',
    address: 'Calle 1 # 2-3',
    city: 'Bogotá',
    region: 'Cundinamarca',
    postalCode: '110111',
  },
  card: { brand: 'VISA', last4: '4242' },
  ...overrides,
});

describe('TypeOrmTransactionRepository', () => {
  let dataSource: DataSource;
  let repository: TypeOrmTransactionRepository;

  const stock = async (): Promise<number> => {
    const [row] = await dataSource.query<{ stock: number }[]>(
      'SELECT stock FROM products WHERE id = $1',
      [product.id],
    );
    return row!.stock;
  };

  const count = async (table: string): Promise<number> => {
    const [row] = await dataSource.query<{ n: number }[]>(
      `SELECT count(*)::int AS n FROM ${table}`,
    );
    return row!.n;
  };

  const deliveryStatus = async (transactionId: string): Promise<string> => {
    const [row] = await dataSource.query<{ status: string }[]>(
      'SELECT status FROM deliveries WHERE transaction_id = $1',
      [transactionId],
    );
    return row!.status;
  };

  const createPending = async (draft: PurchaseDraft = aDraft()): Promise<Transaction> => {
    const created = await repository.createPending(draft);
    if (!created.ok) throw new Error(created.error.type);
    return created.value;
  };

  const resolve = (transaction: Transaction, outcome: GatewayOutcome) => {
    const resolution = resolveTransaction(transaction, outcome);
    if (!resolution.ok) throw new Error(resolution.error.type);
    return repository.applyResolution(resolution.value);
  };

  beforeAll(async () => {
    dataSource = await openTestDataSource();
    repository = new TypeOrmTransactionRepository(dataSource);
  });

  beforeEach(() => resetData(dataSource));

  afterAll(() => dataSource.destroy());

  describe('createPending', () => {
    it('records a pending purchase and reserves its stock', async () => {
      const created = await createPending();

      expect(created).toEqual({
        id: created.id,
        reference: 'ref-1',
        idempotencyKey: 'key-1',
        productId: product.id,
        customerId: created.customerId,
        deliveryId: created.deliveryId,
        quantity: 2,
        ...aDraft().totals,
        status: 'PENDING',
        gatewayTransactionId: null,
        cardBrand: 'VISA',
        cardLast4: '4242',
      });
      for (const id of [created.id, created.customerId, created.deliveryId]) {
        expect(isUuid(id)).toBe(true);
      }
      expect(await stock()).toBe(product.stock - 2);
      expect(await deliveryStatus(created.id)).toBe('PENDING');
      await expect(repository.findById(created.id)).resolves.toEqual(created);
      await expect(repository.findByReference('ref-1')).resolves.toEqual(created);
      await expect(repository.findByIdempotencyKey('key-1')).resolves.toEqual(created);
    });

    it('reuses the customer with the same email and updates their details', async () => {
      const first = await createPending();
      const second = await createPending(
        aDraft({
          reference: 'ref-2',
          idempotencyKey: 'key-2',
          quantity: 1,
          customer: { email: 'ana@example.com', fullName: 'Ana María Gómez', phone: '3109876543' },
        }),
      );

      expect(second.customerId).toBe(first.customerId);
      await expect(
        dataSource.query('SELECT full_name, phone FROM customers WHERE id = $1', [
          first.customerId,
        ]),
      ).resolves.toEqual([{ full_name: 'Ana María Gómez', phone: '3109876543' }]);
    });

    it.each([missingId, 'not-a-uuid'])(
      'returns product-not-found for product %s and writes nothing',
      async (productId) => {
        await expect(repository.createPending(aDraft({ productId }))).resolves.toEqual(
          err(productNotFound(productId)),
        );
        expect(await count('customers')).toBe(0);
        expect(await count('transactions')).toBe(0);
      },
    );

    it('returns insufficient-stock when the quantity exceeds the stock and writes nothing', async () => {
      const quantity = product.stock + 1;
      await expect(repository.createPending(aDraft({ quantity }))).resolves.toEqual(
        err(insufficientStock(product.id, quantity)),
      );
      expect(await stock()).toBe(product.stock);
      expect(await count('customers')).toBe(0);
      expect(await count('transactions')).toBe(0);
    });

    it('returns idempotency-key-taken for a repeated key and keeps the first reservation only', async () => {
      await createPending();
      await expect(repository.createPending(aDraft({ reference: 'ref-2' }))).resolves.toEqual(
        err(idempotencyKeyTaken('key-1')),
      );
      expect(await stock()).toBe(product.stock - 2);
      expect(await count('transactions')).toBe(1);
      expect(await count('deliveries')).toBe(1);
    });

    it('rethrows unexpected database errors and writes nothing', async () => {
      await createPending();
      await expect(repository.createPending(aDraft({ idempotencyKey: 'key-2' }))).rejects.toThrow(
        /transactions_reference_key/,
      );
      expect(await count('transactions')).toBe(1);
      expect(await stock()).toBe(product.stock - 2);
    });

    it('sells the last unit only once under concurrent purchases', async () => {
      await dataSource.query('UPDATE products SET stock = 1 WHERE id = $1', [product.id]);

      const results = await Promise.all([
        repository.createPending(aDraft({ quantity: 1 })),
        repository.createPending(
          aDraft({
            quantity: 1,
            reference: 'ref-2',
            idempotencyKey: 'key-2',
            customer: { email: 'luis@example.com', fullName: 'Luis Pérez', phone: '3007654321' },
          }),
        ),
      ]);

      expect(results.filter((r) => r.ok)).toHaveLength(1);
      expect(results.filter((r) => !r.ok)).toEqual([err(insufficientStock(product.id, 1))]);
      expect(await stock()).toBe(0);
      expect(await count('transactions')).toBe(1);
    });
  });

  describe('lookups', () => {
    it.each([missingId, 'not-a-uuid'])('finds no transaction with id %s', async (id) => {
      await expect(repository.findById(id)).resolves.toBeNull();
    });

    it('finds no transaction with an unknown reference', async () => {
      await expect(repository.findByReference('unknown')).resolves.toBeNull();
    });

    it('finds no transaction with an unknown idempotency key', async () => {
      await expect(repository.findByIdempotencyKey('unknown')).resolves.toBeNull();
    });
  });

  describe('applyResolution', () => {
    it('approves a transaction, assigns its delivery and keeps the stock reserved', async () => {
      const pending = await createPending();

      const stored = await resolve(pending, { status: 'APPROVED', gatewayTransactionId: 'g1' });

      expect(stored).toEqual({ ...pending, status: 'APPROVED', gatewayTransactionId: 'g1' });
      expect(await deliveryStatus(pending.id)).toBe('ASSIGNED');
      expect(await stock()).toBe(product.stock - 2);
    });

    it.each(['DECLINED', 'ERROR'] as const)(
      'records a %s transaction, cancels its delivery and releases the stock',
      async (status) => {
        const pending = await createPending();

        const stored = await resolve(pending, { status });

        expect(stored.status).toBe(status);
        expect(await deliveryStatus(pending.id)).toBe('CANCELLED');
        expect(await stock()).toBe(product.stock);
      },
    );

    it('stores the gateway id of a still pending transaction without other effects', async () => {
      const pending = await createPending();

      const stored = await resolve(pending, { status: 'PENDING', gatewayTransactionId: 'g1' });

      expect(stored).toEqual({ ...pending, gatewayTransactionId: 'g1' });
      expect(await deliveryStatus(pending.id)).toBe('PENDING');
      expect(await stock()).toBe(product.stock - 2);
    });

    it('changes nothing when a late status arrives for a final transaction', async () => {
      const pending = await createPending();
      const approved = await resolve(pending, { status: 'APPROVED', gatewayTransactionId: 'g1' });

      const stored = await resolve(pending, { status: 'DECLINED', gatewayTransactionId: 'g2' });

      expect(stored).toEqual(approved);
      expect(await deliveryStatus(pending.id)).toBe('ASSIGNED');
      expect(await stock()).toBe(product.stock - 2);
    });

    it('applies exactly one of two concurrent final statuses', async () => {
      const pending = await createPending();

      const [first, second] = await Promise.all([
        resolve(pending, { status: 'APPROVED', gatewayTransactionId: 'g1' }),
        resolve(pending, { status: 'DECLINED', gatewayTransactionId: 'g1' }),
      ]);

      expect(first).toEqual(second);
      const approved = first.status === 'APPROVED';
      expect(await deliveryStatus(pending.id)).toBe(approved ? 'ASSIGNED' : 'CANCELLED');
      expect(await stock()).toBe(approved ? product.stock - 2 : product.stock);
    });

    it('releases the stock once when the same decline is applied concurrently', async () => {
      const pending = await createPending();

      await Promise.all([
        resolve(pending, { status: 'DECLINED' }),
        resolve(pending, { status: 'DECLINED' }),
      ]);

      expect(await stock()).toBe(product.stock);
    });

    it('fails for a transaction that does not exist', async () => {
      const pending = await createPending();
      await expect(resolve({ ...pending, id: missingId }, { status: 'APPROVED' })).rejects.toThrow(
        `Transaction ${missingId} not found`,
      );
    });
  });
});
