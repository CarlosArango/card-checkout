import type { Context, Handler } from 'aws-lambda';
import type { DataSource } from 'typeorm';

/** Builds the handler once per container, on the first invocation, and reuses it after. */
export const reusedHandler = <E, R>(build: () => Promise<Handler<E, R>>): Handler<E, R> => {
  let built: Promise<Handler<E, R>> | undefined;
  return async (event: E, context: Context): Promise<R> => {
    built ??= build().catch((error: unknown) => {
      built = undefined;
      throw error;
    });
    const handler = await built;
    return (await handler(event, context, () => undefined)) as R;
  };
};

/** Runs pending migrations; any failure is thrown so the deploy trigger fails. */
export const runMigrations = async (open: () => Promise<DataSource>): Promise<number> => {
  const dataSource = await open();
  try {
    return (await dataSource.runMigrations()).length;
  } finally {
    await dataSource.destroy();
  }
};
