import 'reflect-metadata';
import { type INestApplication, ValidationPipe } from '@nestjs/common';

/** Shared setup for the server and e2e tests. */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.setGlobalPrefix('api');
}
