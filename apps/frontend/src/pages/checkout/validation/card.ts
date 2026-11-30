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
    if (valid) return undefined;
    return number.trim() ? 'Enter a valid card number' : 'Enter the card number';
  },
  expiry: ({ expiry }, now) => {
    if (isExpiryValid(expiry, now)) return undefined;
    return expiry.trim()
      ? 'Enter a date that has not passed, as MM/YY'
      : 'Enter the expiry date, as MM/YY';
  },
  cvc: ({ cvc, number }) => {
    const length = cvcLength(number);
    if (new RegExp(`^\\d{${length}}$`).test(cvc)) return undefined;
    return cvc.trim() ? `Enter the ${length} digits` : 'Enter the CVC';
  },
  holder: ({ holder }) => {
    const name = holder.trim();
    if (!name) return 'Enter the name on the card';
    return name.length <= 120 ? undefined : 'Use up to 120 characters';
  },
};
