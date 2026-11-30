import { isExpiryValid } from './expiry';

describe('isExpiryValid', () => {
  const now = new Date(2026, 10, 30, 23, 59, 59);

  it.each(['11/26', '12/26', '01/27'])('accepts %s', (text) =>
    expect(isExpiryValid(text, now)).toBe(true),
  );

  it.each(['10/26', '12/25', '13/30', '00/30', '1/30', '1230', ''])('rejects "%s"', (text) =>
    expect(isExpiryValid(text, now)).toBe(false),
  );

  it('expires when the next month starts', () => {
    expect(isExpiryValid('12/26', new Date(2026, 11, 31, 23, 59, 59))).toBe(true);
    expect(isExpiryValid('12/26', new Date(2027, 0, 1))).toBe(false);
  });
});
