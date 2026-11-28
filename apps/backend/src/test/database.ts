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
