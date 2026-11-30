import { formatCardNumber, formatExpiry } from './cardFormat';

describe('formatCardNumber', () => {
  it.each([
    ['4242424242424242', '4242 4242 4242 4242'],
    ['4242-4242-4242-4242', '4242 4242 4242 4242'],
    ['42424', '4242 4'],
    ['4242 ', '4242'],
    ['abc', ''],
    ['12345678901234567890', '1234 5678 9012 3456 789'],
  ])('formats %s as "%s"', (text, formatted) => expect(formatCardNumber(text)).toBe(formatted));
});

describe('formatExpiry', () => {
  it.each([
    ['1', '1'],
    ['12', '12'],
    ['123', '12/3'],
    ['1230', '12/30'],
    ['12/30', '12/30'],
    ['12/', '12'],
    ['123045', '12/30'],
  ])('formats %s as %s', (text, formatted) => expect(formatExpiry(text)).toBe(formatted));
});
