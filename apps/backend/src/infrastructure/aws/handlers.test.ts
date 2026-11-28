import type { Context } from 'aws-lambda';
import type { DataSource } from 'typeorm';
import { reusedHandler, runMigrations } from './handlers';

const context = {} as Context;

describe('reusedHandler', () => {
  it('builds the app once and reuses it across invocations', async () => {
    const inner = jest.fn((event: string) => Promise.resolve(`handled ${event}`));
    const build = jest.fn(() => Promise.resolve(inner));
    const handler = reusedHandler(build);

    await expect(handler('a', context, () => undefined)).resolves.toBe('handled a');
    await expect(handler('b', context, () => undefined)).resolves.toBe('handled b');
    expect(build).toHaveBeenCalledTimes(1);
  });

  it('builds again after a failed build', async () => {
    const build = jest
      .fn()
      .mockRejectedValueOnce(new Error('cold start failed'))
      .mockResolvedValueOnce(() => Promise.resolve('ok'));
    const handler = reusedHandler<string, string>(build);

    await expect(handler('a', context, () => undefined)).rejects.toThrow('cold start failed');
    await expect(handler('a', context, () => undefined)).resolves.toBe('ok');
    expect(build).toHaveBeenCalledTimes(2);
  });
});

describe('runMigrations', () => {
  const dataSource = (run: () => Promise<unknown[]>) => {
    const destroy = jest.fn(() => Promise.resolve());
    return { ds: { runMigrations: run, destroy } as unknown as DataSource, destroy };
  };

  it('returns how many migrations ran and closes the connection', async () => {
    const { ds, destroy } = dataSource(() => Promise.resolve([{}, {}]));
    await expect(runMigrations(() => Promise.resolve(ds))).resolves.toBe(2);
    expect(destroy).toHaveBeenCalled();
  });

  it('fails when a migration throws, still closing the connection', async () => {
    const { ds, destroy } = dataSource(() => Promise.reject(new Error('bad migration')));
    await expect(runMigrations(() => Promise.resolve(ds))).rejects.toThrow('bad migration');
    expect(destroy).toHaveBeenCalled();
  });
});
