import type { CheckoutDetails } from '../../state/checkout/types';
import type { CardValues } from './validation/card';

/** An approved test card, valid on the given date. */
export const testCard = (now: Date): CardValues => ({
  number: '4242 4242 4242 4242',
  expiry: `12/${String(now.getFullYear() + 1).slice(-2)}`,
  cvc: '123',
  holder: 'Test Customer',
});

export const testDetails: CheckoutDetails = {
  email: 'customer@example.com',
  fullName: 'Test Customer',
  phone: '3001234567',
  address: 'Calle 1 # 2-3',
  city: 'Bogotá',
  region: 'Cundinamarca',
  postalCode: '110111',
};
