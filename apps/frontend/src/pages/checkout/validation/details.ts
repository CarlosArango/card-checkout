import type { CheckoutDetails } from '../../../state/checkout/types';

const phoneSeparators = /[\s()-]/g;

export function normalizeDetails(details: CheckoutDetails): CheckoutDetails {
  return {
    email: details.email.trim(),
    fullName: details.fullName.trim(),
    phone: details.phone.replace(phoneSeparators, ''),
    address: details.address.trim(),
    city: details.city.trim(),
    region: details.region.trim(),
    postalCode: details.postalCode.trim(),
  };
}

const EMAIL =
  /^[a-z0-9_%+-]{1,64}(?:\.[a-z0-9_%+-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

const text = (max: number, message: string) => (value: string) =>
  value.length >= 1 && value.length <= max ? undefined : message;

const pattern = (regex: RegExp, message: string) => (value: string) =>
  regex.test(value) ? undefined : message;

const isEmail = (value: string) =>
  value.length <= 254 && value.indexOf('@') <= 64 && EMAIL.test(value);

// The same limits as the API's CreateTransactionDto. Values are normalized first.
const rules: Record<keyof CheckoutDetails, (value: string) => string | undefined> = {
  email: (value) => (isEmail(value) ? undefined : 'Enter a valid email'),
  fullName: text(120, 'Enter your full name'),
  phone: pattern(/^\+?\d{7,15}$/, 'Enter a phone with 7 to 15 digits'),
  address: text(200, 'Enter the address'),
  city: text(200, 'Enter the city'),
  region: text(200, 'Enter the department or region'),
  postalCode: pattern(/^\d{6}$/, 'Enter the 6 digits'),
};

export function validateDetail(
  field: keyof CheckoutDetails,
  details: CheckoutDetails,
): string | undefined {
  return rules[field](normalizeDetails(details)[field]);
}
