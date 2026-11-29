export type PaymentConfig =
  { kind: 'fake' } | { kind: 'sandbox'; apiUrl: string; publicKey: string };

/** Reads the `VITE_PAYMENT_*` variables. Errors name the variable and never its value. */
export function paymentConfig(env: Record<string, string | undefined>): PaymentConfig {
  const kind = env.VITE_PAYMENT_GATEWAY || 'fake';
  if (kind === 'fake') return { kind };
  if (kind !== 'sandbox') throw new Error('VITE_PAYMENT_GATEWAY must be fake or sandbox');

  const apiUrl = env.VITE_PAYMENT_API_URL ?? '';
  const url = URL.canParse(apiUrl) ? new URL(apiUrl) : undefined;
  if (url?.protocol !== 'https:' || !url.hostname.startsWith('sandbox.')) {
    throw new Error('VITE_PAYMENT_API_URL must be an https URL on a sandbox.* host');
  }

  const publicKey = env.VITE_PAYMENT_PUBLIC_KEY ?? '';
  if (!publicKey.startsWith('pub_test_')) {
    throw new Error('VITE_PAYMENT_PUBLIC_KEY must be a sandbox key (pub_test_)');
  }

  return { kind, apiUrl: apiUrl.replace(/\/+$/, ''), publicKey };
}
