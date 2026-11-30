import { EncryptJWT, importSPKI } from 'jose';
import type { Card, TokenizeCard, TokenizeResult } from '../tokenizer';

type Settings = { apiUrl: string; publicKey: string };

const TIMEOUT_MS = 10_000;
const failed = (kind: 'rejected' | 'network' | 'unavailable'): TokenizeResult => ({
  ok: false,
  kind,
});

async function encrypt(card: Card, pem: string): Promise<string> {
  const key = await importSPKI(pem, 'RSA-OAEP-256');
  return new EncryptJWT({
    number: card.number,
    cvc: card.cvc,
    exp_month: card.expMonth,
    exp_year: card.expYear,
    card_holder: card.holder,
  })
    .setProtectedHeader({ alg: 'RSA-OAEP-256', enc: 'A256GCM' })
    .encrypt(key);
}

function stringIn(container: unknown, field: string): string | undefined {
  const value = (container as Record<string, unknown> | null | undefined)?.[field];
  return typeof value === 'string' && value ? value : undefined;
}

/**
 * Sends the card to the gateway sandbox, encrypted with its public key. Failures carry only a kind:
 * an error's content could echo card data.
 */
export function sandboxTokenizer({ apiUrl, publicKey }: Settings): TokenizeCard {
  return async (card, signal) => {
    const controller = new AbortController();
    const abort = () => controller.abort();
    const timer = setTimeout(abort, TIMEOUT_MS);
    signal.addEventListener('abort', abort);
    if (signal.aborted) abort();

    const request = (url: string, init: RequestInit = {}) =>
      fetch(url, { ...init, signal: controller.signal }).catch(() => undefined);

    // A body that fails to arrive is a network failure only when the timer or the caller cut it.
    const readJson = (response: Response) =>
      response.json().catch(() => undefined) as Promise<unknown>;
    const unexpected = () => failed(controller.signal.aborted ? 'network' : 'unavailable');

    try {
      // From our API: the gateway's key endpoint lacks the CORS header that browsers require.
      const keyResponse = await request(`${__API_URL__}/tokenization-key`);
      if (!keyResponse) return failed('network');
      if (!keyResponse.ok) return failed('unavailable');
      const pem = stringIn(await readJson(keyResponse), 'publicKey');
      if (!pem) return unexpected();

      const payload = await encrypt(card, pem).catch(() => undefined);
      if (!payload) return failed('unavailable');

      const response = await request(`${apiUrl}/tokens/cards`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${publicKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload }),
      });
      if (!response) return failed('network');
      if (response.status === 422) return failed('rejected');
      if (!response.ok) return failed('unavailable');
      const body = (await readJson(response)) as { data?: unknown } | null | undefined;
      const token = stringIn(body?.data, 'id');
      return token ? { ok: true, token } : unexpected();
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    }
  };
}
