import { loadConfig } from './infrastructure/http/config';
import { createDataSource } from './infrastructure/persistence/typeorm/data-source';

const migrate = async (): Promise<void> => {
  const { databaseUrl } = loadConfig(process.env);
  const dataSource = await createDataSource({ url: databaseUrl, poolSize: 1 }).initialize();
  try {
    const applied = await dataSource.runMigrations();
    console.log(`Applied ${applied.length} migration(s)`);
  } finally {
    await dataSource.destroy();
  }
};

void migrate();
