import { passesLuhn } from './luhn';

describe('passesLuhn', () => {
  it.each(['4242424242424242', '4111111111111111', '5555555555554444', '378282246310005'])(
    'accepts %s',
    (digits) => expect(passesLuhn(digits)).toBe(true),
  );

  it.each(['4242424242424241', '2424242424242424', ''])('rejects "%s"', (digits) =>
    expect(passesLuhn(digits)).toBe(false),
  );
});
