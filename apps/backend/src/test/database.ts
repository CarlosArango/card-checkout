import type { DataSource } from 'typeorm';
import { createDataSource } from '../infrastructure/persistence/typeorm/data-source';
import { insertSeedProducts } from '../infrastructure/persistence/typeorm/migrations/1795824000001-seed-products';

export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? 'postgresql://app:app@localhost:5432/card_checkout_test';

export const openTestDataSource = (): Promise<DataSource> =>
  createDataSource({ url: testDatabaseUrl, poolSize: 5 }).initialize();

export const resetData = async (dataSource: DataSource): Promise<void> => {
  await dataSource.query('TRUNCATE deliveries, transactions, customers, products');
  await insertSeedProducts(dataSource);
};

export type InsertedPurchase = {
  readonly customerId: string;
  readonly transactionId: string;
  readonly deliveryId: string;
};

export const insertPurchase = async (
  dataSource: DataSource,
  productId: string,
): Promise<InsertedPurchase> => {
  const [customer] = await dataSource.query<{ id: string }[]>(
    `INSERT INTO customers (email, full_name, phone)
     VALUES ('ana@example.com', 'Ana Gómez', '3001234567') RETURNING id`,
  );
  const [transaction] = await dataSource.query<{ id: string }[]>(
    `INSERT INTO transactions (reference, idempotency_key, product_id, customer_id, quantity,
       amount_in_cents, base_fee_in_cents, delivery_fee_in_cents, total_in_cents, status,
       card_brand, card_last4)
     VALUES ('ref-1', 'key-1', $1, $2, 1, 100, 10, 10, 120, 'PENDING', 'VISA', '4242')
     RETURNING id`,
    [productId, customer!.id],
  );
  const [delivery] = await dataSource.query<{ id: string }[]>(
    `INSERT INTO deliveries (transaction_id, customer_id, recipient_name, phone, address, city,
       region, postal_code, status)
     VALUES ($1, $2, 'Ana Gómez', '3001234567', 'Calle 1 # 2-3', 'Bogotá', 'Cundinamarca',
       '110111', 'PENDING')
     RETURNING id`,
    [transaction!.id, customer!.id],
  );
  return { customerId: customer!.id, transactionId: transaction!.id, deliveryId: delivery!.id };
};
