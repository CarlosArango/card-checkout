import type { INestApplication } from '@nestjs/common';
import { startTestApp } from '../../test/app';
import { http } from '../../test/http';
import { PRODUCTS } from './tokens';

describe('unexpected errors', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await startTestApp((builder) =>
      builder.overrideProvider(PRODUCTS).useValue({
        findAll: () => Promise.reject(new Error('relation "products" does not exist: SELECT *')),
        findById: () => Promise.resolve(null),
      }),
    );
  });

  afterAll(() => app.close());

  it('answers 500 with a generic body', async () => {
    const res = await http(app).get('/api/v1/products').expect(500);
    expect(res.body).toEqual({ statusCode: 500, message: 'Internal server error' });
  });
});
