import type { INestApplication } from '@nestjs/common';
import { dataSourceOf, startTestApp } from '../../../test/app';
import { resetData } from '../../../test/database';
import { fees } from '../../../test/fakes';
import { http } from '../../../test/http';
import { SEED_PRODUCTS } from '../../persistence/typeorm/migrations/1795824000001-seed-products';

describe('products routes', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await startTestApp();
  });

  beforeEach(() => resetData(dataSourceOf(app)));

  afterAll(() => app.close());

  it('lists every product with its stock', async () => {
    const body: unknown = (await http(app).get('/api/v1/products').expect(200)).body;
    expect(body).toEqual(expect.arrayContaining([...SEED_PRODUCTS]));
    expect(body).toHaveLength(SEED_PRODUCTS.length);
  });

  it('gets a product with the fees and the total', async () => {
    const product = SEED_PRODUCTS[0]!;
    await http(app)
      .get(`/api/v1/products/${product.id}`)
      .expect(200, { ...product, ...fees, totalInCents: product.priceInCents + 1050000 });
  });

  it('answers 404 with the error code for an unknown product', async () => {
    const id = '00000000-0000-4000-8000-000000000000';
    await http(app)
      .get(`/api/v1/products/${id}`)
      .expect(404, {
        statusCode: 404,
        error: 'Not Found',
        message: `Product ${id} not found`,
        code: 'ProductNotFound',
      });
  });

  it('answers 400 for a malformed id', async () => {
    await http(app).get('/api/v1/products/not-a-uuid').expect(400);
  });
});
