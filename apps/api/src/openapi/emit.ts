import 'reflect-metadata';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { configureApp } from '../app.setup';
import { buildOpenApiDocument } from './document';

/**
 * Writes the OpenAPI document to the path given as the first argument.
 * Boots the Nest app without listening and without touching a database.
 * Used by `pnpm gen:client`.
 */
async function emit(): Promise<void> {
  const target = process.argv[2];
  if (!target) {
    throw new Error('Usage: node dist/openapi/emit.js <output.json>');
  }

  const app = configureApp(await NestFactory.create(AppModule, { logger: ['error', 'warn'] }));
  const document = buildOpenApiDocument(app);
  await app.close();

  const outFile = resolve(target);
  await mkdir(dirname(outFile), { recursive: true });
  await writeFile(outFile, `${JSON.stringify(document, null, 2)}\n`);
  process.stdout.write(`OpenAPI document written to ${outFile}\n`);
}

emit().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
