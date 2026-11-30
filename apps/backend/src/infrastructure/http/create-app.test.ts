import type { INestApplication } from '@nestjs/common';
import { startTestApp, testConfig } from '../../test/app';
import { createApp } from './create-app';
import { http } from '../../test/http';

type OpenApi = {
  paths: Record<string, Record<string, { parameters?: { name: string; in: string }[] }>>;
};

describe('createApp', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await startTestApp();
  });

  afterAll(() => app.close());

  describe('API documentation', () => {
    it('serves an OpenAPI document with every route and the idempotency header', async () => {
      const doc = (await http(app).get('/api/docs-json').expect(200)).body as OpenApi;

      expect(Object.keys(doc.paths).sort()).toEqual([
        '/api/v1/acceptance',
        '/api/v1/customers/{id}',
        '/api/v1/deliveries/{id}',
        '/api/v1/payment-events',
        '/api/v1/products',
        '/api/v1/products/{id}',
        '/api/v1/tokenization-key',
        '/api/v1/transactions',
        '/api/v1/transactions/{id}',
      ]);
      expect(doc.paths['/api/v1/transactions']!.post!.parameters).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'Idempotency-Key', in: 'header' }),
        ]),
      );
    });

    it('serves the interactive documentation page', async () => {
      const res = await http(app).get('/api/docs').expect(200);
      expect(res.text).toContain('swagger-ui');
    });
  });

  describe('security headers', () => {
    it('sets nosniff and hides X-Powered-By', async () => {
      const res = await http(app).get('/api/v1/products');
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
      expect(res.headers['x-powered-by']).toBeUndefined();
    });
  });

  describe('CORS', () => {
    it('allows the configured origin and the idempotency header', async () => {
      const res = await http(app)
        .options('/api/v1/transactions')
        .set('Origin', testConfig.corsOrigin!)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type,idempotency-key')
        .expect(204);
      expect(res.headers['access-control-allow-origin']).toBe(testConfig.corsOrigin);
      expect(res.headers['access-control-allow-headers']).toBe('Content-Type,Idempotency-Key');
    });

    it('does not allow another origin', async () => {
      const res = await http(app).get('/api/v1/products').set('Origin', 'https://evil.example');
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('sends no CORS headers when no origin is configured', async () => {
      const sameOrigin = await startTestApp(undefined, { ...testConfig, corsOrigin: undefined });
      const res = await http(sameOrigin)
        .get('/api/v1/products')
        .set('Origin', testConfig.corsOrigin!)
        .expect(200);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
      await sameOrigin.close();
    });
  });

  it('creates a configured app with its own module', async () => {
    const created = await createApp(testConfig);
    created.useLogger(false);
    await created.init();
    await http(created).get('/api/v1/products').expect(200);
    await created.close();
  });
});
