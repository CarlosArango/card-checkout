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

type Rule = { blank: string; wrong: string; accepts: (value: string) => boolean };

const upTo = (max: number, blank: string): Rule => ({
  blank,
  wrong: `Use up to ${max} characters`,
  accepts: (value) => value.length <= max,
});

const isEmail = (value: string) =>
  value.length <= 254 && value.indexOf('@') <= 64 && EMAIL.test(value);

// The same limits as the API's CreateTransactionDto. Values are normalized first.
const rules: Record<keyof CheckoutDetails, Rule> = {
  email: { blank: 'Enter your email', wrong: 'Enter a valid email', accepts: isEmail },
  fullName: upTo(120, 'Enter your full name'),
  phone: {
    blank: 'Enter your phone',
    wrong: 'Enter a phone with 7 to 15 digits',
    accepts: (value) => /^\+?\d{7,15}$/.test(value),
  },
  address: upTo(200, 'Enter the address'),
  city: upTo(200, 'Enter the city'),
  region: upTo(200, 'Enter the department or region'),
  postalCode: {
    blank: 'Enter the postal code',
    wrong: 'The postal code has 6 digits',
    accepts: (value) => /^\d{6}$/.test(value),
  },
};

export function validateDetail(
  field: keyof CheckoutDetails,
  details: CheckoutDetails,
): string | undefined {
  const { blank, wrong, accepts } = rules[field];
  const value = normalizeDetails(details)[field];
  if (value === '') return blank;
  return accepts(value) ? undefined : wrong;
}
