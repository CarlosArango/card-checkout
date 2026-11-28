import type { DataSource } from 'typeorm';
import { createDataSource } from '../infrastructure/persistence/typeorm/data-source';

export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? 'postgresql://app:app@localhost:5432/card_checkout_test';

export const openTestDataSource = (): Promise<DataSource> =>
  createDataSource({ url: testDatabaseUrl, poolSize: 5 }).initialize();
