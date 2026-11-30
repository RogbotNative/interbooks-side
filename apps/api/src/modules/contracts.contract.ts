import { Module } from '@nestjs/common';
import { AuthContract } from './auth/auth.contract';

/**
 * Every route contract, registered so the OpenAPI document (and so the generated client and
 * mocks) covers it. When a task builds a module for real, it moves that module's controller out
 * of this list and into its own *.module.ts, keeping the route decorators unchanged.
 */
@Module({
  controllers: [AuthContract],
})
export class ContractsModule {}
