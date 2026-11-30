import type { Fees } from '../../domain/transaction/totals';

export type SandboxGatewayConfig = {
  readonly kind: 'sandbox';
  readonly apiUrl: string;
  readonly publicKey: string;
  readonly privateKey: string;
  readonly integritySecret: string;
  readonly eventsSecret: string;
};

export type PaymentGatewayConfig = { readonly kind: 'fake' } | SandboxGatewayConfig;

export type AppConfig = {
  readonly databaseUrl: string;
  readonly databasePoolSize: number;
  readonly fees: Fees;
  readonly corsOrigin: string | undefined;
  readonly port: number;
  readonly paymentGateway: PaymentGatewayConfig;
};

type Env = Record<string, string | undefined>;

const required = (env: Env, name: string): string => {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
};

const nonNegativeInteger = (env: Env, name: string, fallback?: number): number => {
  const raw = env[name]?.trim();
  if (!raw && fallback !== undefined) return fallback;
  const value = Number(required(env, name));
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`Environment variable ${name} must be a non-negative integer`);
  }
  return value;
};

const url = (env: Env, name: string, protocols: string[]): string => {
  const value = required(env, name);
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Environment variable ${name} must be a valid URL`);
  }
  if (!protocols.includes(parsed.protocol)) {
    throw new Error(`Environment variable ${name} must use ${protocols.join(' or ')}`);
  }
  return value;
};

const sandboxKey = (env: Env, name: string, prefix: string): string => {
  const value = required(env, name);
  if (!value.startsWith(prefix)) {
    throw new Error(
      `Environment variable ${name} must be a sandbox key (${prefix}…): only sandbox keys are allowed`,
    );
  }
  return value;
};

const sandboxUrl = (env: Env, name: string): string => {
  const value = url(env, name, ['https:']);
  if (!new URL(value).hostname.startsWith('sandbox.')) {
    throw new Error(
      `Environment variable ${name} must point at the gateway sandbox (a sandbox.* host)`,
    );
  }
  return value.replace(/\/+$/, '');
};

const paymentGateway = (env: Env): PaymentGatewayConfig => {
  const kind = env.PAYMENT_GATEWAY?.trim() || 'fake';
  if (kind === 'fake') return { kind };
  if (kind !== 'sandbox') {
    throw new Error('Environment variable PAYMENT_GATEWAY must be fake or sandbox');
  }
  return {
    kind,
    apiUrl: sandboxUrl(env, 'PAYMENT_API_URL'),
    publicKey: sandboxKey(env, 'PAYMENT_PUBLIC_KEY', 'pub_test_'),
    privateKey: sandboxKey(env, 'PAYMENT_PRIVATE_KEY', 'prv_test_'),
    integritySecret: sandboxKey(env, 'PAYMENT_INTEGRITY_SECRET', 'test_integrity_'),
    eventsSecret: sandboxKey(env, 'PAYMENT_EVENTS_SECRET', 'test_events_'),
  };
};

export const loadConfig = (env: Env): AppConfig => ({
  databaseUrl: url(env, 'DATABASE_URL', ['postgres:', 'postgresql:']),
  databasePoolSize: nonNegativeInteger(env, 'DATABASE_POOL_SIZE', 5),
  fees: {
    baseFeeInCents: nonNegativeInteger(env, 'BASE_FEE_IN_CENTS'),
    deliveryFeeInCents: nonNegativeInteger(env, 'DELIVERY_FEE_IN_CENTS'),
  },
  corsOrigin: env.CORS_ORIGIN?.trim()
    ? new URL(url(env, 'CORS_ORIGIN', ['http:', 'https:'])).origin
    : undefined,
  port: nonNegativeInteger(env, 'PORT', 3000),
  paymentGateway: paymentGateway(env),
});
