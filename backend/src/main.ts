import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { getEnv } from './infra/env/env';

async function bootstrap() {
  const env = getEnv();
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Apex Terminal — Executive Aviation Reservations API')
    .setDescription(
      'DDD-based reservation system for VIP lounges, boarding gates, hangars, and ground services.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  await app.listen(env.PORT);

  const logger = new Logger('Bootstrap');
  logger.log(`Apex Terminal API running at http://localhost:${env.PORT}`);
  logger.log(`Swagger UI available at http://localhost:${env.PORT}/docs`);
}

bootstrap();
