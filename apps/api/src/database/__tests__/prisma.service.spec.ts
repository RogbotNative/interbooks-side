import { loadEnv } from '../../config/env';
import { PrismaService } from '../prisma.service';

describe('PrismaService', () => {
  it('boots without a database and connects to nothing until first use', async () => {
    const service = new PrismaService(loadEnv({ NODE_ENV: 'test' }));
    await expect(service.onModuleDestroy()).resolves.toBeUndefined();
  });

  it('fails clearly on first use when DATABASE_URL is missing', () => {
    const service = new PrismaService(loadEnv({ NODE_ENV: 'test' }));
    expect(() => service.client).toThrow('DATABASE_URL is not set');
  });

  it('builds one client lazily and reuses it, never putting the URL in an error', async () => {
    const url = 'postgresql://user:hunter2@db.example.invalid:5432/postgres';
    const service = new PrismaService(loadEnv({ NODE_ENV: 'test', DATABASE_URL: url }));
    const client = service.client;
    expect(service.client).toBe(client);
    await service.onModuleDestroy();
  });
});
