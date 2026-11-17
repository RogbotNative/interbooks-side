import { type HealthResponse, HealthResponseSchema } from '@bookz/schemas';
import { Controller, Get, Inject } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { ENV } from '../../config/config.module';
import type { Env } from '../../config/env';

class HealthResponseDto extends createZodDto(HealthResponseSchema, { codec: true }) {}

// TODO(BKZ-11): mark this route public when the default-deny role guard lands.
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(@Inject(ENV) private readonly env: Env) {}

  @Get()
  @ZodResponse({ status: 200, description: 'The API is up', type: HealthResponseDto })
  getHealth(): HealthResponse {
    return { status: 'ok', version: this.env.APP_VERSION, time: new Date().toISOString() };
  }
}
