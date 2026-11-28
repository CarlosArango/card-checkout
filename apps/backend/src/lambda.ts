import serverlessExpress from '@codegenie/serverless-express';
import type { RequestListener } from 'node:http';
import { awsReaders } from './infrastructure/aws/aws-readers';
import { loadAwsEnv } from './infrastructure/aws/aws-env';
import { reusedHandler } from './infrastructure/aws/handlers';
import { loadConfig } from './infrastructure/http/config';
import { createApp } from './infrastructure/http/create-app';

export const handler = reusedHandler(async () => {
  const config = loadConfig(await loadAwsEnv(process.env, awsReaders()));
  const app = await createApp(config);
  await app.init();
  return serverlessExpress({ app: app.getHttpAdapter().getInstance() as RequestListener });
});
