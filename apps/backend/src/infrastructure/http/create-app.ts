import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import type { AppConfig } from './config';

export const API_PREFIX = 'api/v1';

export const configureApp = (app: INestApplication): INestApplication => {
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  return app;
};

export const createApp = async (config: AppConfig): Promise<INestApplication> =>
  configureApp(await NestFactory.create(AppModule.forRoot(config)));
