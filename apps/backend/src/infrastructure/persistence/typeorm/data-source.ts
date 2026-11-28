import { DataSource } from 'typeorm';

export type DataSourceConfig = {
  readonly url: string;
  readonly poolSize: number;
};

export const createDataSource = ({ url, poolSize }: DataSourceConfig): DataSource =>
  new DataSource({
    type: 'postgres',
    url,
    entities: [],
    migrations: [],
    migrationsTransactionMode: 'each',
    synchronize: false,
    logging: false,
    extra: { max: poolSize },
  });
