import { Inject, Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { PrismaClient } from '../generated/prisma/client';

export type { PrismaClient } from '../generated/prisma/client';

/** The client inside `$transaction(async (tx) => …)`: repositories accept either. */
export type PrismaTx = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$extends'
>;

/**
 * The API's one database connection (DECISION-14: only the API talks to Supabase). Built on first
 * use, so the app still boots with no database: the OpenAPI emit and the contract tests never
 * query. Only `*.repository.ts` files use it (ARCHITECTURE.md §4).
 *
 * The connection URL is never logged or put in an error message: it holds a password.
 */
@Injectable()
export class PrismaService implements OnModuleDestroy {
  private instance: PrismaClient | undefined;

  constructor(@Inject(ENV) private readonly env: Env) {}

  get client(): PrismaClient {
    if (!this.instance) {
      const connectionString = this.env.DATABASE_URL;
      if (!connectionString) {
        throw new Error('DATABASE_URL is not set, so the API has no database to use.');
      }
      this.instance = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
    }
    return this.instance;
  }

  async onModuleDestroy(): Promise<void> {
    const instance = this.instance;
    this.instance = undefined;
    await instance?.$disconnect();
  }
}
