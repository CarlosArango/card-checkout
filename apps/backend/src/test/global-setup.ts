import { Client } from 'pg';
import { createDataSource } from '../infrastructure/persistence/typeorm/data-source';
import { testDatabaseUrl } from './database';

const redacted = (url: URL): string => {
  const copy = new URL(url);
  if (copy.password) copy.password = '***';
  return copy.toString();
};

export default async function globalSetup(): Promise<void> {
  const url = new URL(testDatabaseUrl);
  const name = url.pathname.slice(1);
  if (!name.endsWith('_test')) {
    throw new Error(`Refusing to reset "${name}": the test database name must end with _test`);
  }

  const serverUrl = new URL(url);
  serverUrl.pathname = '/postgres';
  const admin = new Client({ connectionString: serverUrl.toString() });
  try {
    await admin.connect();
  } catch (cause) {
    throw new Error(
      `Test database unreachable at ${redacted(url)}. Start it with \`docker compose up -d\`.`,
      { cause },
    );
  }
  try {
    const existing = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (existing.rowCount === 0) await admin.query(`CREATE DATABASE "${name}"`);
  } finally {
    await admin.end();
  }

  const dataSource = await createDataSource({ url: testDatabaseUrl, poolSize: 1 }).initialize();
  try {
    await dataSource.dropDatabase();
    await dataSource.runMigrations();
  } finally {
    await dataSource.destroy();
  }
}
