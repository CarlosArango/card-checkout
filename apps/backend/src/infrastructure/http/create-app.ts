import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import type { AppConfig } from './config';
import { IDEMPOTENCY_KEY_HEADER } from './idempotency-key.decorator';
import { InvalidJsonFilter } from './invalid-json.filter';

export const API_PREFIX = 'api/v1';
export const DOCS_PATH = 'api/docs';

const setUpDocs = (app: INestApplication): void => {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('card-checkout API')
      .setDescription('Buy a product paying by card through a payment gateway sandbox.')
      .setVersion('1')
      .build(),
  );
  SwaggerModule.setup(DOCS_PATH, app, document);
};

export const configureApp = (app: INestApplication, config: AppConfig): INestApplication => {
  app.use(helmet());
  if (config.corsOrigin) {
    app.enableCors({
      origin: [config.corsOrigin],
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type', IDEMPOTENCY_KEY_HEADER],
    });
  }
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new InvalidJsonFilter());
  setUpDocs(app);
  return app;
};

export const createApp = async (config: AppConfig): Promise<INestApplication> =>
  configureApp(await NestFactory.create(AppModule.forRoot(config)), config);
