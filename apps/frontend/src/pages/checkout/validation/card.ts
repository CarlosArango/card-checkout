import { onlyDigits } from '../../../domain/cardFormat';
import { detectBrand } from '../../../domain/detectBrand';
import { isExpiryValid } from '../../../domain/expiry';
import { passesLuhn } from '../../../domain/luhn';

export type CardValues = { number: string; expiry: string; cvc: string; holder: string };

export const emptyCard: CardValues = { number: '', expiry: '', cvc: '', holder: '' };

export const cvcLength = (number: string): number =>
  detectBrand(onlyDigits(number)) === 'AMEX' ? 4 : 3;

export const cardValidators: Record<
  keyof CardValues,
  (card: CardValues, now: Date) => string | undefined
> = {
  number: ({ number }) => {
    const digits = onlyDigits(number);
    const valid = digits.length >= 13 && digits.length <= 19 && passesLuhn(digits);
    return valid ? undefined : 'Enter a valid card number';
  },
  expiry: ({ expiry }, now) =>
    isExpiryValid(expiry, now) ? undefined : 'Enter a date that has not passed, as MM/YY',
  cvc: ({ cvc, number }) => {
    const length = cvcLength(number);
    return new RegExp(`^\\d{${length}}$`).test(cvc) ? undefined : `Enter the ${length} digits`;
  },
  holder: ({ holder }) => {
    const name = holder.trim();
    return name && name.length <= 120 ? undefined : 'Enter the name on the card';
  },
};
