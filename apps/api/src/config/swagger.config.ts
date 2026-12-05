import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Mounts the Swagger UI and OpenAPI document under `/api`. */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('NextChat API')
    .setDescription(
      'Realtime chat backend: JWT auth, user profiles and a global Socket.IO chat room.',
    )
    .setVersion('1.0.0')
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Paste the token returned by POST /api/auth/login or /api/auth/register.',
    })
    .addTag('auth', 'Registration, login and the current session')
    .addTag('users', 'User profiles')
    .addTag('chat', 'REST access to the global chat room')
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('api/docs', app, document, {
    jsonDocumentUrl: 'api/docs-json',
    customSiteTitle: 'NextChat API Docs',
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });
}
