import { DataSource } from 'typeorm';
import { CreateSchema1795824000000 } from './migrations/1795824000000-create-schema';
import { SeedProducts1795824000001 } from './migrations/1795824000001-seed-products';
import { customerSchema, deliverySchema, productSchema } from './schemas';

export type DataSourceConfig = {
  readonly url: string;
  readonly poolSize: number;
};

export const createDataSource = ({ url, poolSize }: DataSourceConfig): DataSource =>
  new DataSource({
    type: 'postgres',
    url,
    entities: [productSchema, customerSchema, deliverySchema],
    migrations: [CreateSchema1795824000000, SeedProducts1795824000001],
    migrationsTransactionMode: 'each',
    synchronize: false,
    logging: false,
    extra: { max: poolSize },
  });
