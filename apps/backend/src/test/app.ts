import type { INestApplication } from '@nestjs/common';
import type { TestingModuleBuilder } from '@nestjs/testing';
import { Test } from '@nestjs/testing';
import type { DataSource } from 'typeorm';
import { AppModule } from '../infrastructure/http/app.module';
import type { AppConfig } from '../infrastructure/http/config';
import { configureApp } from '../infrastructure/http/create-app';
import { DATA_SOURCE } from '../infrastructure/http/tokens';
import { testDatabaseUrl } from './database';
import { fees } from './fakes';

export const testConfig: AppConfig = {
  databaseUrl: testDatabaseUrl,
  fees,
  corsOrigin: 'http://localhost:5173',
  port: 0,
  paymentGateway: { kind: 'fake' },
};

export const startTestApp = async (
  customize: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
): Promise<INestApplication> => {
  const moduleRef = await customize(
    Test.createTestingModule({ imports: [AppModule.forRoot(testConfig)] }),
  ).compile();
  const app = configureApp(moduleRef.createNestApplication({ logger: false }), testConfig);
  await app.init();
  return app;
};

export const dataSourceOf = (app: INestApplication): DataSource => app.get<DataSource>(DATA_SOURCE);
