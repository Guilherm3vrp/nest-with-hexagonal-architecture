import { IIndicator } from '@interfaces';
import { Injectable } from '@nestjs/common';
import { HealthIndicator, HealthIndicatorResult } from '@nestjs/terminus';

@Injectable()
export class DatabaseIndicator extends HealthIndicator implements IIndicator {
  isHealthy(key: string): HealthIndicatorResult {
    return this.getStatus(key, true, {
      latency: `0ms`,
      dialect: 'postgres',
      database: 'postgres',
    });
  }
}
