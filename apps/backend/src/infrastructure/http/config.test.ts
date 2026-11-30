import { loadConfig } from './config';

const valid = {
  DATABASE_URL: 'postgresql://app:app@localhost:5432/card_checkout',
  BASE_FEE_IN_CENTS: '250000',
  DELIVERY_FEE_IN_CENTS: '800000',
  CORS_ORIGIN: 'http://localhost:5173/',
};

describe('loadConfig', () => {
  it('reads a valid environment', () => {
    expect(loadConfig({ ...valid, PORT: '4000', DATABASE_POOL_SIZE: '1' })).toEqual({
      databaseUrl: valid.DATABASE_URL,
      databasePoolSize: 1,
      fees: { baseFeeInCents: 250000, deliveryFeeInCents: 800000 },
      corsOrigin: 'http://localhost:5173',
      port: 4000,
      paymentGateway: { kind: 'fake' },
    });
  });

  it.each([undefined, '', '  '])('leaves CORS off when CORS_ORIGIN is %p', (origin) => {
    expect(loadConfig({ ...valid, CORS_ORIGIN: origin }).corsOrigin).toBeUndefined();
  });

  it('defaults the port to 3000 and the pool to 5 connections', () => {
    expect(loadConfig(valid).port).toBe(3000);
    expect(loadConfig(valid).databasePoolSize).toBe(5);
  });

  it.each(['DATABASE_URL', 'BASE_FEE_IN_CENTS', 'DELIVERY_FEE_IN_CENTS'])(
    'fails naming %s when it is missing',
    (name) => {
      expect(() => loadConfig({ ...valid, [name]: undefined })).toThrow(name);
      expect(() => loadConfig({ ...valid, [name]: '  ' })).toThrow(name);
    },
  );

  it.each(['-1', '2.5', 'abc'])('fails naming BASE_FEE_IN_CENTS when it is %s', (fee) => {
    expect(() => loadConfig({ ...valid, BASE_FEE_IN_CENTS: fee })).toThrow(
      'BASE_FEE_IN_CENTS must be a non-negative integer',
    );
  });

  it.each([
    ['DATABASE_URL', 'not a url', 'must be a valid URL'],
    ['DATABASE_URL', 'mysql://localhost/db', 'must use postgres: or postgresql:'],
    ['CORS_ORIGIN', 'ftp://example.com', 'must use http: or https:'],
  ])('fails naming %s when it is %s', (name, value, message) => {
    expect(() => loadConfig({ ...valid, [name]: value })).toThrow(`${name} ${message}`);
  });

  describe('payment gateway', () => {
    const sandbox = {
      ...valid,
      PAYMENT_GATEWAY: 'sandbox',
      PAYMENT_API_URL: 'https://sandbox.example.co/v1/',
      PAYMENT_PUBLIC_KEY: 'pub_test_abc',
      PAYMENT_PRIVATE_KEY: 'prv_test_abc',
      PAYMENT_INTEGRITY_SECRET: 'test_integrity_abc',
      PAYMENT_EVENTS_SECRET: 'test_events_abc',
    };

    it.each([undefined, '', 'fake'])('uses the fake gateway when PAYMENT_GATEWAY is %p', (kind) => {
      expect(loadConfig({ ...valid, PAYMENT_GATEWAY: kind }).paymentGateway).toEqual({
        kind: 'fake',
      });
    });

    it('reads the sandbox settings', () => {
      expect(loadConfig(sandbox).paymentGateway).toEqual({
        kind: 'sandbox',
        apiUrl: 'https://sandbox.example.co/v1',
        publicKey: 'pub_test_abc',
        privateKey: 'prv_test_abc',
        integritySecret: 'test_integrity_abc',
        eventsSecret: 'test_events_abc',
      });
    });

    it('fails naming PAYMENT_GATEWAY when it is unknown', () => {
      expect(() => loadConfig({ ...valid, PAYMENT_GATEWAY: 'live' })).toThrow(
        'PAYMENT_GATEWAY must be fake or sandbox',
      );
    });

    it.each([
      'PAYMENT_API_URL',
      'PAYMENT_PUBLIC_KEY',
      'PAYMENT_PRIVATE_KEY',
      'PAYMENT_INTEGRITY_SECRET',
      'PAYMENT_EVENTS_SECRET',
    ])('fails naming %s when the sandbox is selected without it', (name) => {
      expect(() => loadConfig({ ...sandbox, [name]: undefined })).toThrow(name);
    });

    it.each([
      ['PAYMENT_PUBLIC_KEY', 'pub_prod_abc'],
      ['PAYMENT_PRIVATE_KEY', 'prv_prod_abc'],
      ['PAYMENT_INTEGRITY_SECRET', 'prod_integrity_abc'],
      ['PAYMENT_EVENTS_SECRET', 'prod_events_abc'],
    ])('refuses the production value of %s', (name, value) => {
      const load = () => loadConfig({ ...sandbox, [name]: value });
      expect(load).toThrow(`${name} must be a sandbox key`);
      expect(load).not.toThrow(value);
    });

    it.each(['https://production.example.co/v1', 'http://sandbox.example.co/v1'])(
      'refuses PAYMENT_API_URL %s',
      (value) => {
        expect(() => loadConfig({ ...sandbox, PAYMENT_API_URL: value })).toThrow('PAYMENT_API_URL');
      },
    );
  });
});
