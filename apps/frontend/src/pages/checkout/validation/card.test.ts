import { type CardValues, cardValidators } from './card';

const now = new Date(2026, 10, 15);
const card: CardValues = {
  number: '4242 4242 4242 4242',
  expiry: '12/30',
  cvc: '123',
  holder: 'Ana Gómez',
};
const check = (field: keyof CardValues, values: Partial<CardValues>) =>
  cardValidators[field]({ ...card, ...values }, now);

describe('card validators', () => {
  it.each(['4242 4242 4242 4242', '4222222222222', '3782 8224 6310 005', '4000000000000000006'])(
    'accept the number %s',
    (number) => expect(check('number', { number })).toBeUndefined(),
  );

  it.each(['4242 4242 4242 4241', '422222222222', '0'.repeat(20)])(
    'reject the number "%s"',
    (number) => expect(check('number', { number })).toBe('Enter a valid card number'),
  );

  it('tell a missing value from a wrong one', () => {
    expect(check('number', { number: '' })).toBe('Enter the card number');
    expect(check('expiry', { expiry: '' })).toBe('Enter the expiry date, as MM/YY');
    expect(check('expiry', { expiry: '13/30' })).toBe('Enter a date that has not passed, as MM/YY');
    expect(check('cvc', { cvc: '' })).toBe('Enter the CVC');
    expect(check('holder', { holder: ' ' })).toBe('Enter the name on the card');
    expect(check('holder', { holder: 'a'.repeat(121) })).toBe('Use up to 120 characters');
  });

  it('accept the current month and reject the previous one and month 13', () => {
    expect(check('expiry', { expiry: '11/26' })).toBeUndefined();
    expect(check('expiry', { expiry: '10/26' })).toBeDefined();
    expect(check('expiry', { expiry: '13/30' })).toBeDefined();
  });

  it('expect 4 CVC digits for American Express and 3 for the rest', () => {
    const amex = '3782 8224 6310 005';
    expect(check('cvc', { cvc: '123' })).toBeUndefined();
    expect(check('cvc', { cvc: '1234' })).toBe('Enter the 3 digits');
    expect(check('cvc', { cvc: '12a' })).toBeDefined();
    expect(check('cvc', { cvc: '1234', number: amex })).toBeUndefined();
    expect(check('cvc', { cvc: '123', number: amex })).toBe('Enter the 4 digits');
  });

  it('accept a name on card of 1 to 120 characters', () => {
    expect(check('holder', { holder: 'A' })).toBeUndefined();
    expect(check('holder', { holder: 'a'.repeat(120) })).toBeUndefined();
    expect(check('holder', { holder: 'a'.repeat(121) })).toBeDefined();
    expect(check('holder', { holder: '  ' })).toBeDefined();
  });
});
