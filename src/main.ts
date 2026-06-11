import { Logger } from '@nestjs/common';
import { bootstrap } from './bootstrap';

const logger = new Logger('main');

try {
  await bootstrap(logger);
} catch (error) {
  logger.error(error);
  process.exit(1);
}
