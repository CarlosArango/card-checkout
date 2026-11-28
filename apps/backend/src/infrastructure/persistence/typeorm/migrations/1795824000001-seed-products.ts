import type { MigrationInterface, QueryRunner } from 'typeorm';
import type { Product } from '../../../../domain/product/product';

export const SEED_PRODUCTS: readonly Product[] = [
  {
    id: '3f6c1a52-8b1e-4c7a-9d2e-5a1b7c3e9f01',
    name: 'Wireless noise-cancelling headphones',
    description: 'Over-ear headphones with active noise cancelling and 30 hours of battery.',
    priceInCents: 34990000,
    stock: 5,
    imageUrl: '/images/products/wireless-headphones.webp',
  },
  {
    id: '3f6c1a52-8b1e-4c7a-9d2e-5a1b7c3e9f02',
    name: 'Ceramic pour-over coffee set',
    description: 'Hand-glazed dripper, carafe and two cups for slow morning coffee.',
    priceInCents: 14990000,
    stock: 12,
    imageUrl: '/images/products/pour-over-set.webp',
  },
  {
    id: '3f6c1a52-8b1e-4c7a-9d2e-5a1b7c3e9f03',
    name: 'Canvas weekender bag',
    description: 'Water-resistant canvas bag with leather handles, sized for two nights away.',
    priceInCents: 8990000,
    stock: 8,
    imageUrl: '/images/products/weekender-bag.webp',
  },
];

type Queryable = { query(sql: string, parameters?: unknown[]): Promise<unknown> };

export const insertSeedProducts = async (db: Queryable): Promise<void> => {
  for (const p of SEED_PRODUCTS) {
    await db.query(
      `INSERT INTO products (id, name, description, price_in_cents, stock, image_url)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [p.id, p.name, p.description, p.priceInCents, p.stock, p.imageUrl],
    );
  }
};

export class SeedProducts1795824000001 implements MigrationInterface {
  name = 'SeedProducts1795824000001';

  up(queryRunner: QueryRunner): Promise<void> {
    return insertSeedProducts(queryRunner);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DELETE FROM products WHERE id = ANY($1)', [
      SEED_PRODUCTS.map((p) => p.id),
    ]);
  }
}
