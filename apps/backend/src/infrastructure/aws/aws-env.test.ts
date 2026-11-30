import type { AwsReaders } from './aws-env';
import { databaseUrlFrom, loadAwsEnv } from './aws-env';

// Fake value with characters a URL must encode.
const RESERVED_CHARS = 'not-real@x/y';

const secret = JSON.stringify({
  username: 'app',
  password: RESERVED_CHARS,
  host: 'db.internal',
  port: 5432,
  dbname: 'card_checkout',
});

const readers = (overrides: Partial<AwsReaders> = {}): AwsReaders => ({
  readSecret: jest.fn(() => Promise.resolve(secret)),
  readParameters: jest.fn(() =>
    Promise.resolve({
      'public-key': 'pub_test_a',
      'private-key': 'prv_test_a',
      'integrity-secret': 'test_integrity_a',
      'events-secret': 'test_events_a',
      unrelated: 'x',
    }),
  ),
  ...overrides,
});

describe('databaseUrlFrom', () => {
  it('builds an encoded PostgreSQL URL with TLS from the RDS secret', () => {
    const url = new URL(databaseUrlFrom(secret));
    expect(url.protocol).toBe('postgresql:');
    expect(decodeURIComponent(url.password)).toBe(RESERVED_CHARS);
    expect(url.host).toBe('db.internal:5432');
    expect(url.pathname).toBe('/card_checkout');
    expect(url.searchParams.get('sslmode')).toBe('no-verify');
  });

  it('defaults the database name to postgres', () => {
    const withoutName = { ...(JSON.parse(secret) as Record<string, unknown>), dbname: undefined };
    expect(new URL(databaseUrlFrom(JSON.stringify(withoutName))).pathname).toBe('/postgres');
  });

  it.each([
    ['not JSON', 'nope', 'not valid JSON'],
    ['missing fields', JSON.stringify({ username: 'app' }), 'missing fields'],
    ['null', 'null', 'missing fields'],
  ])('rejects a secret that is %s without echoing it', (_, raw, message) => {
    expect(() => databaseUrlFrom(raw)).toThrow(message);
  });
});

describe('loadAwsEnv', () => {
  it('fills DATABASE_URL and the payment keys from AWS', async () => {
    const aws = readers();
    const env = await loadAwsEnv(
      {
        DATABASE_SECRET_ARN: 'arn:secret',
        PAYMENT_PARAMETERS_PATH: '/card-checkout/payment',
        BASE_FEE_IN_CENTS: '1',
      },
      aws,
    );

    expect(aws.readSecret).toHaveBeenCalledWith('arn:secret');
    expect(aws.readParameters).toHaveBeenCalledWith('/card-checkout/payment');
    expect(env).toMatchObject({
      BASE_FEE_IN_CENTS: '1',
      DATABASE_URL: databaseUrlFrom(secret),
      PAYMENT_PUBLIC_KEY: 'pub_test_a',
      PAYMENT_PRIVATE_KEY: 'prv_test_a',
      PAYMENT_INTEGRITY_SECRET: 'test_integrity_a',
      PAYMENT_EVENTS_SECRET: 'test_events_a',
    });
    expect(env).not.toHaveProperty('unrelated');
  });

  it('leaves payment keys unset when the parameters do not exist yet', async () => {
    const env = await loadAwsEnv(
      { PAYMENT_PARAMETERS_PATH: '/card-checkout/payment' },
      readers({ readParameters: () => Promise.resolve({}) }),
    );
    expect(env.PAYMENT_PRIVATE_KEY).toBeUndefined();
  });

  it('changes nothing outside AWS', async () => {
    const aws = readers();
    await expect(loadAwsEnv({ DATABASE_URL: 'postgresql://x' }, aws)).resolves.toEqual({
      DATABASE_URL: 'postgresql://x',
    });
    expect(aws.readSecret).not.toHaveBeenCalled();
    expect(aws.readParameters).not.toHaveBeenCalled();
  });

  it('fails when the secret cannot be read', async () => {
    await expect(
      loadAwsEnv(
        { DATABASE_SECRET_ARN: 'arn:secret' },
        readers({ readSecret: () => Promise.reject(new Error('AccessDenied')) }),
      ),
    ).rejects.toThrow('AccessDenied');
  });
});
