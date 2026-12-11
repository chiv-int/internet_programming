import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';


export function configureApp(app: INestApplication) {


  app.use(helmet());


  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );



  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173' });
}
