/** Splits a complete MM/YY expiry; the month is not range-checked. */
export function parseExpiry(text: string): { month: string; year: string } | undefined {
  const [, month, year] = /^(\d{2})\/(\d{2})$/.exec(text) ?? [];
  return month && year ? { month, year } : undefined;
}

/** True for a real month that has not ended at `now`. */
export function isExpiryValid(text: string, now: Date): boolean {
  const expiry = parseExpiry(text);
  if (!expiry) return false;
  const month = Number(expiry.month);
  if (month < 1 || month > 12) return false;
  // Month is 1-based, so this is the first instant after the expiry month.
  return now < new Date(2000 + Number(expiry.year), month, 1);
}
