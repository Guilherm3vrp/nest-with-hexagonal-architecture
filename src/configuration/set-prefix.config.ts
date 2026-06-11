import { Logger } from '@nestjs/common';
import { NestFastifyApplication } from '@nestjs/platform-fastify';

export function SetPrefixConfig(app: NestFastifyApplication, logger: Logger) {
  const prefix = getPrefix(process.env?.ENVIRONMENT) + '/api';

  app.setGlobalPrefix(prefix);

  logger.log(`Prefix set to: ${prefix}`);

  return prefix;
}

function getPrefix(environment?: string): string {
  if (!environment) {
    return 'dev';
  }
  switch (environment.replace(/\//g, '').trim().toLowerCase()) {
    //development
    case 'dev':
      return 'dev';

    case 'develop':
      return 'dev';

    case 'development':
      return 'dev';

    //testing
    case 'test':
      return 'test';

    case 'testing':
      return 'test';

    //release candidate
    case 'rc':
      return 'rc';

    case 'release-candidate':
      return 'rc';

    //production
    case 'release':
      return 'prod';

    case 'production':
      return 'prod';

    case 'prod':
      return 'prod';
  }

  return 'dev';
}
