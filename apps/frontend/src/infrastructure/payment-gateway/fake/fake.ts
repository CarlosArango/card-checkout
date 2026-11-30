import type { TokenizeCard } from '../tokenizer';

/** The API's fake gateway reads the last four digits back from this token. */
export const tokenizeFake: TokenizeCard = ({ number }) =>
  Promise.resolve({ ok: true, token: `tok_fake_${number.slice(-4)}_${crypto.randomUUID()}` });
