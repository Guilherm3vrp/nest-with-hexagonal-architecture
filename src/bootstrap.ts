import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { LogginDevInterceptor } from '@commons/interceptors/loggin-dev.interceptor';
import { SwaggerConfig } from './configuration/swagger.config';
import { SetPrefixConfig } from './configuration/set-prefix.config';

export async function bootstrap(logger: Logger, with_deno: boolean = false) {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter());

  if (process.env.LOGGING?.trim() === 'true') {
    app.useGlobalInterceptors(new LogginDevInterceptor());
  }

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
    }),
  );

  SwaggerConfig(app, logger);
  const prefix = SetPrefixConfig(app, logger);

  app.enableCors({
    origin: '*',
  });

  if (with_deno) {
    await app.init();
  } else {
    const port = process.env?.PORT || 8000;
    await app.listen(port, '0.0.0.0');
    logger.log(`Application is running: http://0.0.0.0:${port}/${prefix}`);
  }

  return app;
}
