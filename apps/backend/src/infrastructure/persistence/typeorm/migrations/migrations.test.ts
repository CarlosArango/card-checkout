import type { DataSource } from 'typeorm';
import { openTestDataSource } from '../../../../test/database';
import { SEED_PRODUCTS } from './1795824000001-seed-products';

const tables = (dataSource: DataSource): Promise<string[]> =>
  dataSource
    .query<{ table_name: string }[]>(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name <> 'migrations' ORDER BY table_name`,
    )
    .then((rows) => rows.map((r) => r.table_name));

const executed = (dataSource: DataSource): Promise<string[]> =>
  dataSource
    .query<{ name: string }[]>('SELECT name FROM migrations ORDER BY id')
    .then((rows) => rows.map((r) => r.name));

describe('migrations', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = await openTestDataSource();
    await dataSource.dropDatabase();
    await dataSource.runMigrations();
  });

  afterAll(() => dataSource.destroy());

  describe('applied to an empty database', () => {
    it('creates the four tables and records every migration', async () => {
      await expect(tables(dataSource)).resolves.toEqual([
        'customers',
        'deliveries',
        'products',
        'transactions',
      ]);
      await expect(executed(dataSource)).resolves.toEqual([
        'CreateSchema1795824000000',
        'SeedProducts1795824000001',
      ]);
    });

    it('seeds the catalog with positive prices and stock', async () => {
      const products = await dataSource.query<
        { id: string; price_in_cents: number; stock: number }[]
      >('SELECT id, price_in_cents, stock FROM products ORDER BY id');
      expect(products.map((p) => p.id)).toEqual(SEED_PRODUCTS.map((p) => p.id));
      for (const product of products) {
        expect(product.price_in_cents).toBeGreaterThan(0);
        expect(product.stock).toBeGreaterThan(0);
      }
    });
  });

  it('runs nothing when every migration already ran', async () => {
    await expect(dataSource.runMigrations()).resolves.toEqual([]);
    await expect(executed(dataSource)).resolves.toHaveLength(2);
  });

  it('reverts migrations one at a time and re-applies them', async () => {
    await dataSource.undoLastMigration();
    await expect(dataSource.query('SELECT count(*)::int AS n FROM products')).resolves.toEqual([
      { n: 0 },
    ]);
    await expect(executed(dataSource)).resolves.toEqual(['CreateSchema1795824000000']);

    await dataSource.undoLastMigration();
    await expect(tables(dataSource)).resolves.toEqual([]);
    await expect(executed(dataSource)).resolves.toEqual([]);

    await dataSource.runMigrations();
    await expect(executed(dataSource)).resolves.toHaveLength(2);
  });

  it('stores only display fields of the card', async () => {
    const columns = await dataSource.query<{ column_name: string }[]>(
      `SELECT column_name FROM information_schema.columns
       WHERE table_name = 'transactions' ORDER BY column_name`,
    );
    const names = columns.map((c) => c.column_name);
    expect(names).toEqual(expect.arrayContaining(['card_brand', 'card_last4']));
    expect(names.filter((n) => /card|cvc|token/.test(n))).toEqual(['card_brand', 'card_last4']);
  });
});
