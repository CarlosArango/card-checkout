export type Card = {
  number: string;
  cvc: string;
  expMonth: string;
  expYear: string;
  holder: string;
};

export type TokenizeFailure = 'rejected' | 'network' | 'unavailable';

export type TokenizeResult = { ok: true; token: string } | { ok: false; kind: TokenizeFailure };

export type TokenizeCard = (card: Card, signal: AbortSignal) => Promise<TokenizeResult>;
