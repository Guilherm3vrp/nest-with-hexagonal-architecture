import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from './configuration/configuration';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ResponseFormatInterceptor } from '@commons/interceptors/response-format.interceptor';
import { ResponseErrorFormatInterceptor } from '@commons/interceptors/response-error-format.interceptor';
import { DatabaseModule } from '@database/database.module';
import { HealthModule } from './imports/modules';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { MetricsController } from '@controllers';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    DatabaseModule,
    HealthModule,
    PrometheusModule.register({
      path: '/metrics',
      defaultMetrics: {
        enabled: false,
      },
      controller: MetricsController,
    }),
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseFormatInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: ResponseErrorFormatInterceptor,
    },
  ],
})
export class AppModule {}
