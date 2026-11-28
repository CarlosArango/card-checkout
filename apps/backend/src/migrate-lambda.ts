import { awsReaders } from './infrastructure/aws/aws-readers';
import { loadAwsEnv } from './infrastructure/aws/aws-env';
import { runMigrations } from './infrastructure/aws/handlers';
import { loadConfig } from './infrastructure/http/config';
import { createDataSource } from './infrastructure/persistence/typeorm/data-source';

export const handler = async (): Promise<{ applied: number }> => {
  const { databaseUrl } = loadConfig(await loadAwsEnv(process.env, awsReaders()));
  const applied = await runMigrations(() =>
    createDataSource({ url: databaseUrl, poolSize: 1 }).initialize(),
  );
  console.log(`Applied ${applied} migration(s)`);
  return { applied };
};
