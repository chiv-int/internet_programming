import { ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { resolve } from 'node:path';
import { PrismaExceptionFilter } from './common/prisma-exception.filter.js';
import { requestLogger } from './common/request-logger.js';
import { SocketIoAdapter } from './realtime/socket-io.adapter.js';

export function configureApp(app: NestExpressApplication) {
  const config = app.get(ConfigService);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));

  if (config.get('NODE_ENV') !== 'test') app.use(requestLogger);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip properties that are not in the DTO...
      forbidNonWhitelisted: true, // ...or rather, refuse the request with 400
      transform: true, // turn the plain JSON into an instance of the DTO
    }),
  );

  app.useGlobalFilters(
    new PrismaExceptionFilter(app.get(HttpAdapterHost).httpAdapter),
  );

  app.enableCors({ origin: config.get('WEB_ORIGIN') });
  app.useWebSocketAdapter(
    new SocketIoAdapter(app, config.getOrThrow('WEB_ORIGIN')),
  );

  app.useStaticAssets(resolve(config.getOrThrow<string>('UPLOAD_DIR')), {
    prefix: '/uploads/',
    index: false,
    dotfiles: 'deny',
  });

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Campus Events API')
      .setVersion('0.11.0')
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup('docs', app, document);
}
