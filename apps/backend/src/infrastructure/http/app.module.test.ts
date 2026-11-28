import { startTestApp, dataSourceOf } from '../../test/app';
import { http } from '../../test/http';

describe('AppModule', () => {
  it('boots against the database and releases it on close', async () => {
    const app = await startTestApp();
    const dataSource = dataSourceOf(app);
    expect(dataSource.isInitialized).toBe(true);

    await http(app).get('/api/v1/unknown').expect(404);

    await app.close();
    expect(dataSource.isInitialized).toBe(false);
  });
});
