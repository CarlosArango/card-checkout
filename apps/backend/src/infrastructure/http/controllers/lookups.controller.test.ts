import type { INestApplication } from '@nestjs/common';
import { dataSourceOf, startTestApp } from '../../../test/app';
import { insertPurchase, resetData } from '../../../test/database';
import { http } from '../../../test/http';
import { SEED_PRODUCTS } from '../../persistence/typeorm/migrations/1795824000001-seed-products';

const missingId = '00000000-0000-4000-8000-000000000000';

describe('customer and delivery routes', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await startTestApp();
  });

  beforeEach(() => resetData(dataSourceOf(app)));

  afterAll(() => app.close());

  it('gets the customer and the delivery of a purchase', async () => {
    const { customerId, transactionId, deliveryId } = await insertPurchase(
      dataSourceOf(app),
      SEED_PRODUCTS[0]!.id,
    );

    await http(app).get(`/api/v1/customers/${customerId}`).expect(200, {
      id: customerId,
      email: 'ana@example.com',
      fullName: 'Ana Gómez',
      phone: '3001234567',
    });
    await http(app).get(`/api/v1/deliveries/${deliveryId}`).expect(200, {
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
    });
  });

  it.each([
    ['customers', 'CustomerNotFound'],
    ['deliveries', 'DeliveryNotFound'],
  ])('answers 404 for an unknown id in %s', async (resource, code) => {
    const body: unknown = (await http(app).get(`/api/v1/${resource}/${missingId}`).expect(404))
      .body;
    expect(body).toMatchObject({ statusCode: 404, code });
  });

  it.each(['customers', 'deliveries'])('answers 400 for a malformed id in %s', async (resource) => {
    await http(app).get(`/api/v1/${resource}/not-a-uuid`).expect(400);
  });
});
