type Env = Record<string, string | undefined>;

export type DatabaseSecret = {
  readonly username: string;
  readonly password: string;
  readonly host: string;
  readonly port: number;
  readonly dbname?: string;
};

export type AwsReaders = {
  readonly readSecret: (id: string) => Promise<string>;
  /** Parameter values under a path, keyed by the last path segment. */
  readonly readParameters: (path: string) => Promise<Record<string, string>>;
};

const PAYMENT_PARAMETERS: Readonly<Record<string, string>> = {
  'public-key': 'PAYMENT_PUBLIC_KEY',
  'private-key': 'PAYMENT_PRIVATE_KEY',
  'integrity-secret': 'PAYMENT_INTEGRITY_SECRET',
  'events-secret': 'PAYMENT_EVENTS_SECRET',
};

const isDatabaseSecret = (value: unknown): value is DatabaseSecret => {
  if (typeof value !== 'object' || value === null) return false;
  const secret = value as Record<string, unknown>;
  return (
    typeof secret.username === 'string' &&
    typeof secret.password === 'string' &&
    typeof secret.host === 'string' &&
    typeof secret.port === 'number'
  );
};

export const databaseUrlFrom = (raw: string): string => {
  let secret: unknown;
  try {
    secret = JSON.parse(raw);
  } catch {
    throw new Error('The database secret is not valid JSON');
  }
  if (!isDatabaseSecret(secret)) throw new Error('The database secret is missing fields');
  const url = new URL('postgresql://localhost');
  url.username = secret.username;
  url.password = secret.password;
  url.hostname = secret.host;
  url.port = String(secret.port);
  url.pathname = `/${secret.dbname ?? 'postgres'}`;
  // Encrypted in transit; the RDS CA is not in Node's trust store, so the certificate is not verified.
  url.searchParams.set('sslmode', 'no-verify');
  return url.toString();
};

/**
 * Fills the environment from AWS before `loadConfig`: `DATABASE_URL` from the secret named by
 * `DATABASE_SECRET_ARN`, and the `PAYMENT_*` keys from the parameters under `PAYMENT_PARAMETERS_PATH`.
 */
export const loadAwsEnv = async (env: Env, readers: AwsReaders): Promise<Env> => {
  const filled: Env = { ...env };
  if (env.DATABASE_SECRET_ARN) {
    filled.DATABASE_URL = databaseUrlFrom(await readers.readSecret(env.DATABASE_SECRET_ARN));
  }
  if (env.PAYMENT_PARAMETERS_PATH) {
    const parameters = await readers.readParameters(env.PAYMENT_PARAMETERS_PATH);
    for (const [name, variable] of Object.entries(PAYMENT_PARAMETERS)) {
      if (parameters[name]) filled[variable] = parameters[name];
    }
  }
  return filled;
};
