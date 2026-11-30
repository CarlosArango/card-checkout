import type { INestApplication } from '@nestjs/common';
import { gatewayError } from '../../../shared/errors';
import { err, ok } from '../../../shared/result';
import { startTestApp } from '../../../test/app';
import { mockGateway } from '../../../test/fakes';
import { http } from '../../../test/http';
import { PAYMENT_GATEWAY } from '../tokens';

describe('tokenization key route', () => {
  const gateway = mockGateway();
  let app: INestApplication;

  beforeAll(async () => {
    app = await startTestApp((builder) =>
      builder.overrideProvider(PAYMENT_GATEWAY).useValue(gateway),
    );
  });

  afterAll(() => app.close());

  it('returns only the key, unchanged, and forbids caching it', async () => {
    const publicKey = '-----BEGIN PUBLIC KEY----- AAAA BBBB -----END PUBLIC KEY-----';
    gateway.getTokenizationKey.mockResolvedValue(ok(publicKey));
    await http(app)
      .get('/api/v1/tokenization-key')
      .expect('Cache-Control', 'no-store')
      .expect(200, { publicKey });
  });

  it('answers 502 without gateway details when the gateway has no key', async () => {
    gateway.getTokenizationKey.mockResolvedValue(
      err(gatewayError('tokenization key read rejected (401)')),
    );
    await http(app).get('/api/v1/tokenization-key').expect(502, {
      statusCode: 502,
      error: 'Bad Gateway',
      message: 'The payment gateway is not available',
      code: 'GatewayError',
    });
  });

  it('answers 502 in fake mode', async () => {
    const fake = await startTestApp();
    await http(fake).get('/api/v1/tokenization-key').expect(502);
    await fake.close();
  });
});
