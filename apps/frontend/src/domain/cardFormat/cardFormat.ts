export const MAX_CARD_DIGITS = 19;

export const onlyDigits = (text: string): string => text.replace(/\D/g, '');

export function formatCardNumber(text: string): string {
  const digits = onlyDigits(text).slice(0, MAX_CARD_DIGITS);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatExpiry(text: string): string {
  const digits = onlyDigits(text).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}
