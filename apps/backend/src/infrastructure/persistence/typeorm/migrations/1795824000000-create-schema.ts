import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSchema1795824000000 implements MigrationInterface {
  name = 'CreateSchema1795824000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE products (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL,
        description text NOT NULL,
        price_in_cents integer NOT NULL CHECK (price_in_cents >= 0),
        stock integer NOT NULL CHECK (stock >= 0),
        image_url text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await queryRunner.query(`
      CREATE TABLE customers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email text NOT NULL UNIQUE,
        full_name text NOT NULL,
        phone text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await queryRunner.query(`
      CREATE TABLE transactions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        reference text NOT NULL UNIQUE,
        idempotency_key text NOT NULL UNIQUE,
        product_id uuid NOT NULL REFERENCES products (id),
        customer_id uuid NOT NULL REFERENCES customers (id),
        quantity integer NOT NULL CHECK (quantity > 0),
        amount_in_cents integer NOT NULL CHECK (amount_in_cents >= 0),
        base_fee_in_cents integer NOT NULL CHECK (base_fee_in_cents >= 0),
        delivery_fee_in_cents integer NOT NULL CHECK (delivery_fee_in_cents >= 0),
        total_in_cents integer NOT NULL CHECK (total_in_cents >= 0),
        status text NOT NULL CHECK (status IN ('PENDING', 'APPROVED', 'DECLINED', 'ERROR')),
        gateway_transaction_id text,
        card_brand text NOT NULL,
        card_last4 text NOT NULL CHECK (card_last4 ~ '^[0-9]{4}$'),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await queryRunner.query(`
      CREATE TABLE deliveries (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        transaction_id uuid NOT NULL UNIQUE REFERENCES transactions (id),
        customer_id uuid NOT NULL REFERENCES customers (id),
        recipient_name text NOT NULL,
        phone text NOT NULL,
        address text NOT NULL,
        city text NOT NULL,
        region text NOT NULL,
        postal_code text NOT NULL,
        status text NOT NULL CHECK (status IN ('PENDING', 'ASSIGNED', 'CANCELLED')),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE deliveries, transactions, customers, products');
  }
}
