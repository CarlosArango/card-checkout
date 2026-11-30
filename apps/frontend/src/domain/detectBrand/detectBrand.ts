import type { CardBrand } from '@card-checkout/contracts';

const brands: Array<[CardBrand, RegExp]> = [
  ['VISA', /^4/],
  ['MASTERCARD', /^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d\d|27[01]\d|2720)/],
  ['AMEX', /^3[47]/],
  ['DINERS', /^(30[0-5]|36|38|39)/],
];

/** Detects the brand from the digits typed so far. */
export function detectBrand(digits: string): CardBrand {
  return brands.find(([, pattern]) => pattern.test(digits))?.[0] ?? 'OTHER';
}
