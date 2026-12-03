import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ZodSerializerInterceptor, ZodValidationPipe } from 'nestjs-zod';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { ContractsModule } from './modules/contracts.contract';
import { HealthModule } from './modules/health/health.module';

@Module({
  // ContractsModule: route contracts not built yet (BKZ-09); each answers 501 NOT_IMPLEMENTED.
  imports: [ConfigModule, DatabaseModule, HealthModule, AuthModule, ContractsModule],
  providers: [
    // Every request body/query/param is validated against its Zod DTO...
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    // ...and every response is parsed by its Zod DTO before it leaves the API.
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
  ],
})
export class AppModule {}
