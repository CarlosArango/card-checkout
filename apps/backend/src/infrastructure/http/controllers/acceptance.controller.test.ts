import type { INestApplication } from '@nestjs/common';
import { gatewayError } from '../../../shared/errors';
import { err, ok } from '../../../shared/result';
import { startTestApp } from '../../../test/app';
import { anAcceptance, mockGateway } from '../../../test/fakes';
import { http } from '../../../test/http';
import { PAYMENT_GATEWAY } from '../tokens';

describe('acceptance route', () => {
  const gateway = mockGateway();
  let app: INestApplication;

  beforeAll(async () => {
    app = await startTestApp((builder) =>
      builder.overrideProvider(PAYMENT_GATEWAY).useValue(gateway),
    );
  });

  afterAll(() => app.close());

  it('returns both documents and forbids caching them', async () => {
    gateway.getAcceptance.mockResolvedValue(ok(anAcceptance()));
    await http(app)
      .get('/api/v1/acceptance')
      .expect('Cache-Control', 'no-store')
      .expect(200, anAcceptance());
  });

  it('answers 502 without gateway details when the gateway fails', async () => {
    gateway.getAcceptance.mockResolvedValue(err(gatewayError('acceptance read rejected (401)')));
    await http(app).get('/api/v1/acceptance').expect(502, {
      statusCode: 502,
      error: 'Bad Gateway',
      message: 'The payment gateway is not available',
      code: 'GatewayError',
    });
  });
});
