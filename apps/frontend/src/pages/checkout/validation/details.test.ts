import type { CheckoutDetails } from '../../../state/checkout/types';
import { normalizeDetails, validateDetail } from './details';

const details: CheckoutDetails = {
  email: 'ana@example.com',
  fullName: 'Ana Gómez',
  phone: '3001234567',
  address: 'Calle 1 # 2-3',
  city: 'Bogotá',
  region: 'Cundinamarca',
  postalCode: '110111',
};
const check = (field: keyof CheckoutDetails, value: string) =>
  validateDetail(field, { ...details, [field]: value });

const x = (length: number) => 'x'.repeat(length);

describe('delivery validators', () => {
  it.each<[keyof CheckoutDetails, string[]]>([
    ['email', ['ana@example.com', ' Ana@Example.com ', 'a.b+c@mail.example.co', `${x(64)}@a.co`]],
    ['fullName', ['A', x(120)]],
    ['phone', ['1234567', x(0) + '123456789012345', '+573001234567', '(300) 123-4567']],
    ['address', ['1', x(200)]],
    ['city', ['B', x(200), ' Bogotá ']],
    ['region', ['C', x(200)]],
    ['postalCode', ['110111', ' 110111 ']],
  ])('accept a valid %s', (field, values) => {
    expect(values.map((value) => check(field, value))).toEqual(values.map(() => undefined));
  });

  it.each<[keyof CheckoutDetails, string[]]>([
    [
      'email',
      [
        '',
        'ana',
        'ana@',
        '@example.com',
        'ana@example',
        'a b@example.com',
        'a..b@example.com',
        `${x(65)}@a.co`,
        `a@${`${x(60)}.`.repeat(5)}co`,
      ],
    ],
    ['fullName', ['', ' ', x(121)]],
    ['phone', ['', '123456', '1234567890123456', '300a1234567', '57+3001234567']],
    ['address', ['', x(201)]],
    ['city', ['', '   ', x(201)]],
    ['region', ['', x(201)]],
    ['postalCode', ['', '1101', '1101111', '11011a']],
  ])('reject an invalid %s', (field, values) => {
    for (const value of values)
      expect([value, check(field, value)]).toEqual([value, expect.any(String)]);
  });

  it.each<[keyof CheckoutDetails, string, string, string]>([
    ['email', 'Enter your email', 'ana', 'Enter a valid email'],
    ['fullName', 'Enter your full name', x(121), 'Use up to 120 characters'],
    ['phone', 'Enter your phone', '123', 'Enter a phone with 7 to 15 digits'],
    ['address', 'Enter the address', x(201), 'Use up to 200 characters'],
    ['city', 'Enter the city', x(201), 'Use up to 200 characters'],
    ['region', 'Enter the department or region', x(201), 'Use up to 200 characters'],
    ['postalCode', 'Enter the postal code', '1101', 'The postal code has 6 digits'],
  ])('tell a missing %s from a wrong one', (field, missing, value, wrong) => {
    expect(check(field, ' ')).toBe(missing);
    expect(check(field, value)).toBe(wrong);
  });

  it('normalizes the details the API will receive', () => {
    expect(normalizeDetails({ ...details, city: ' Bogotá ', phone: '(300) 123-4567' })).toEqual(
      details,
    );
  });
});
