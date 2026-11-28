import { loadConfig } from './config';

const valid = {
  DATABASE_URL: 'postgresql://app:app@localhost:5432/card_checkout',
  BASE_FEE_IN_CENTS: '250000',
  DELIVERY_FEE_IN_CENTS: '800000',
  CORS_ORIGIN: 'http://localhost:5173/',
};

describe('loadConfig', () => {
  it('reads a valid environment', () => {
    expect(loadConfig({ ...valid, PORT: '4000' })).toEqual({
      databaseUrl: valid.DATABASE_URL,
      fees: { baseFeeInCents: 250000, deliveryFeeInCents: 800000 },
      corsOrigin: 'http://localhost:5173',
      port: 4000,
    });
  });

  it('defaults the port to 3000', () => {
    expect(loadConfig(valid).port).toBe(3000);
  });

  it.each(Object.keys(valid))('fails naming %s when it is missing', (name) => {
    expect(() => loadConfig({ ...valid, [name]: undefined })).toThrow(name);
    expect(() => loadConfig({ ...valid, [name]: '  ' })).toThrow(name);
  });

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
});
