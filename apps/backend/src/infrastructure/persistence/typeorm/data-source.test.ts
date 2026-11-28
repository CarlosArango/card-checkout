import type { DataSource } from 'typeorm';
import { openTestDataSource } from '../../../test/database';

describe('createDataSource', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = await openTestDataSource();
  });

  afterAll(() => dataSource.destroy());

  it('connects to PostgreSQL and runs raw queries', async () => {
    await expect(dataSource.query('SELECT 1 AS one')).resolves.toEqual([{ one: 1 }]);
  });

  it('has no pending migrations after the global setup', async () => {
    await expect(dataSource.showMigrations()).resolves.toBe(false);
  });
});
