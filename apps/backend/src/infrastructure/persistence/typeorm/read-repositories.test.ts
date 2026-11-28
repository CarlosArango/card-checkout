import type { DataSource } from 'typeorm';
import { insertPurchase, openTestDataSource, resetData } from '../../../test/database';
import { TypeOrmCustomerRepository } from './customer.repository';
import { TypeOrmDeliveryRepository } from './delivery.repository';
import { SEED_PRODUCTS } from './migrations/1795824000001-seed-products';
import { TypeOrmProductRepository } from './product.repository';

const missingId = '00000000-0000-4000-8000-000000000000';
const seeded = SEED_PRODUCTS[0]!;

describe('TypeORM read repositories', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = await openTestDataSource();
  });

  beforeEach(() => resetData(dataSource));

  afterAll(() => dataSource.destroy());

  describe('products', () => {
    const products = () => new TypeOrmProductRepository(dataSource);

    it('lists every product with its stock, ordered by name', async () => {
      const all = await products().findAll();
      expect(all.map((p) => p.name)).toEqual(SEED_PRODUCTS.map((p) => p.name).sort());
      expect(all).toEqual(expect.arrayContaining([...SEED_PRODUCTS]));
    });

    it('finds a product by id', async () => {
      await expect(products().findById(seeded.id)).resolves.toEqual(seeded);
    });

    it.each([missingId, 'not-a-uuid'])('returns null for id %s', async (id) => {
      await expect(products().findById(id)).resolves.toBeNull();
    });
  });

  describe('customers and deliveries', () => {
    it('finds the customer and delivery of a purchase', async () => {
      const { customerId, transactionId, deliveryId } = await insertPurchase(dataSource, seeded.id);

      await expect(new TypeOrmCustomerRepository(dataSource).findById(customerId)).resolves.toEqual(
        {
          id: customerId,
          email: 'ana@example.com',
          fullName: 'Ana Gómez',
          phone: '3001234567',
        },
      );
      await expect(new TypeOrmDeliveryRepository(dataSource).findById(deliveryId)).resolves.toEqual(
        {
          id: deliveryId,
          transactionId,
          customerId,
          recipientName: 'Ana Gómez',
          phone: '3001234567',
          address: 'Calle 1 # 2-3',
          city: 'Bogotá',
          region: 'Cundinamarca',
          postalCode: '110111',
          status: 'PENDING',
        },
      );
    });

    it.each([missingId, 'not-a-uuid'])('returns null for id %s', async (id) => {
      await expect(new TypeOrmCustomerRepository(dataSource).findById(id)).resolves.toBeNull();
      await expect(new TypeOrmDeliveryRepository(dataSource).findById(id)).resolves.toBeNull();
    });
  });
});
