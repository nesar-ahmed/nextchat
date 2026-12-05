import 'reflect-metadata';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { setupSwagger } from './config';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  const port = config.get<number>('port') ?? 4000;
  const corsOrigin = config.get<string>('corsOrigin') ?? 'http://localhost:3000';

  app.enableCors({
    origin: corsOrigin.split(',').map((origin) => origin.trim()),
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });

  configureApp(app);
  app.useStaticAssets(join(__dirname, '..', 'public'), { prefix: '/assets/' });
  setupSwagger(app);

  await app.listen(port);

  logger.log(`REST API       http://localhost:${port}/api`);
  logger.log(`Swagger docs   http://localhost:${port}/api/docs`);
  logger.log(`OpenAPI JSON   http://localhost:${port}/api/docs-json`);
  logger.log(`Default avatar http://localhost:${port}/assets/avatars/default.svg`);
  logger.log(`Socket.IO      ws://localhost:${port}/chat`);
}

void bootstrap();
