import type { Fees } from '../../domain/transaction/totals';

export type AppConfig = {
  readonly databaseUrl: string;
  readonly fees: Fees;
  readonly corsOrigin: string;
  readonly port: number;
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

export const loadConfig = (env: Env): AppConfig => ({
  databaseUrl: url(env, 'DATABASE_URL', ['postgres:', 'postgresql:']),
  fees: {
    baseFeeInCents: nonNegativeInteger(env, 'BASE_FEE_IN_CENTS'),
    deliveryFeeInCents: nonNegativeInteger(env, 'DELIVERY_FEE_IN_CENTS'),
  },
  corsOrigin: new URL(url(env, 'CORS_ORIGIN', ['http:', 'https:'])).origin,
  port: nonNegativeInteger(env, 'PORT', 3000),
});
