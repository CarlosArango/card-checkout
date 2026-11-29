import { tokenizeFake } from './fake';
import type { PaymentConfig } from './paymentConfig';
import type { TokenizeCard } from './tokenizer';

// Loaded on demand, so fake builds don't download the encryption library.
const loadSandbox = () => import('./sandbox');

export function makeTokenizer(
  config: PaymentConfig,
  load: () => Promise<Pick<typeof import('./sandbox'), 'sandboxTokenizer'>> = loadSandbox,
): TokenizeCard {
  if (config.kind === 'fake') return tokenizeFake;
  return async (card, signal) => {
    const sandbox = await load().catch(() => undefined);
    if (!sandbox) return { ok: false, kind: 'network' };
    return sandbox.sandboxTokenizer(config)(card, signal);
  };
}
