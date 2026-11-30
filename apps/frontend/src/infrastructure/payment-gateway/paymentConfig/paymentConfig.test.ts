import { paymentConfig } from './paymentConfig';

const sandbox = {
  VITE_PAYMENT_GATEWAY: 'sandbox',
  VITE_PAYMENT_API_URL: 'https://sandbox.example.com/v1',
  VITE_PAYMENT_PUBLIC_KEY: 'pub_test_example',
};

describe('paymentConfig', () => {
  it.each([undefined, '', 'fake'])(
    'uses the fake gateway for %p, without other variables',
    (mode) => {
      expect(paymentConfig({ VITE_PAYMENT_GATEWAY: mode })).toEqual({ kind: 'fake' });
    },
  );

  it('accepts sandbox values and drops the trailing slash', () => {
    const env = { ...sandbox, VITE_PAYMENT_API_URL: `${sandbox.VITE_PAYMENT_API_URL}/` };
    expect(paymentConfig(env)).toEqual({
      kind: 'sandbox',
      apiUrl: 'https://sandbox.example.com/v1',
      publicKey: 'pub_test_example',
    });
  });

  it.each([
    ['VITE_PAYMENT_GATEWAY', 'live'],
    ['VITE_PAYMENT_API_URL', 'https://production.example.com/v1'],
    ['VITE_PAYMENT_API_URL', 'http://sandbox.example.com/v1'],
    ['VITE_PAYMENT_API_URL', 'nonsense'],
    ['VITE_PAYMENT_API_URL', undefined],
    ['VITE_PAYMENT_PUBLIC_KEY', 'pub_prod_example'],
    ['VITE_PAYMENT_PUBLIC_KEY', undefined],
  ])('rejects %s=%s, naming the variable and not its value', (name, value) => {
    const attempt = () => paymentConfig({ ...sandbox, [name]: value });
    expect(attempt).toThrow(name);
    if (value) expect(attempt).not.toThrow(value);
  });
});
