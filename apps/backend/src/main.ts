import { loadConfig } from './infrastructure/http/config';
import { createApp } from './infrastructure/http/create-app';

const bootstrap = async (): Promise<void> => {
  const config = loadConfig(process.env);
  const app = await createApp(config);
  app.enableShutdownHooks();
  await app.listen(config.port);
};

void bootstrap();
