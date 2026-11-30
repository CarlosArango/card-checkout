import { detectBrand } from './detectBrand';

describe('detectBrand', () => {
  it.each([
    ['VISA', ['4', '4242']],
    ['MASTERCARD', ['51', '55', '2221', '2229', '2230', '2300', '2699', '2700', '2719', '2720']],
    ['AMEX', ['34', '37']],
    ['DINERS', ['300', '305', '36', '38', '39']],
    ['OTHER', ['', '2', '3', '5', '50', '56', '2220', '2721', '30', '306', '35', '6011']],
  ])('detects %s', (brand, prefixes) => {
    expect(prefixes.map(detectBrand)).toEqual(prefixes.map(() => brand));
  });
});
