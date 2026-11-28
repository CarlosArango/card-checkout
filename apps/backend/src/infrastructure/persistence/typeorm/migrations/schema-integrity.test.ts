import type { DataSource } from 'typeorm';
import { openTestDataSource, resetData } from '../../../../test/database';
import { SEED_PRODUCTS } from './1795824000001-seed-products';

const productId = SEED_PRODUCTS[0]!.id;

const insertCustomer = async (
  dataSource: DataSource,
  email = 'ana@example.com',
): Promise<string> => {
  const [row] = await dataSource.query<{ id: string }[]>(
    `INSERT INTO customers (email, full_name, phone) VALUES ($1, 'Ana', '3001234567') RETURNING id`,
    [email],
  );
  return row!.id;
};

const insertTransaction = (
  dataSource: DataSource,
  customerId: string,
  { reference = 'ref-1', idempotencyKey = 'key-1', status = 'PENDING' } = {},
): Promise<unknown> =>
  dataSource.query(
    `INSERT INTO transactions (reference, idempotency_key, product_id, customer_id, quantity,
       amount_in_cents, base_fee_in_cents, delivery_fee_in_cents, total_in_cents, status,
       card_brand, card_last4)
     VALUES ($1, $2, $3, $4, 1, 100, 10, 10, 120, $5, 'VISA', '4242')`,
    [reference, idempotencyKey, productId, customerId, status],
  );

describe('schema integrity', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = await openTestDataSource();
  });

  beforeEach(() => resetData(dataSource));

  afterAll(() => dataSource.destroy());

  it('rejects a negative stock', async () => {
    await expect(
      dataSource.query('UPDATE products SET stock = -1 WHERE id = $1', [productId]),
    ).rejects.toThrow(/products_stock_check/);
  });

  it('rejects a duplicate customer email', async () => {
    await insertCustomer(dataSource);
    await expect(insertCustomer(dataSource)).rejects.toThrow(/customers_email_key/);
  });

  it('rejects a duplicate idempotency key', async () => {
    const customerId = await insertCustomer(dataSource);
    await insertTransaction(dataSource, customerId);
    await expect(insertTransaction(dataSource, customerId, { reference: 'ref-2' })).rejects.toThrow(
      /transactions_idempotency_key_key/,
    );
  });

  it('rejects a duplicate reference', async () => {
    const customerId = await insertCustomer(dataSource);
    await insertTransaction(dataSource, customerId);
    await expect(
      insertTransaction(dataSource, customerId, { idempotencyKey: 'key-2' }),
    ).rejects.toThrow(/transactions_reference_key/);
  });

  it('rejects an unknown transaction status', async () => {
    const customerId = await insertCustomer(dataSource);
    await expect(insertTransaction(dataSource, customerId, { status: 'REFUNDED' })).rejects.toThrow(
      /transactions_status_check/,
    );
  });

  it('rejects a transaction for a product that does not exist', async () => {
    const customerId = await insertCustomer(dataSource);
    await dataSource.query('DELETE FROM products WHERE id = $1', [productId]);
    await expect(insertTransaction(dataSource, customerId)).rejects.toThrow(
      /transactions_product_id_fkey/,
    );
  });
});
