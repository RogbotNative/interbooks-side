import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { loadEnv } from './config/env';
import { setupSwaggerUi } from './openapi/document';

/** Loads apps/api/.env when it exists. Real environments set variables directly. */
function loadDotEnv(): void {
  try {
    process.loadEnvFile();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}

async function bootstrap(): Promise<void> {
  loadDotEnv();
  const env = loadEnv();

  const app = configureApp(
    await NestFactory.create(AppModule, {
      cors: env.CORS_ORIGINS.length > 0 ? { origin: env.CORS_ORIGINS, credentials: true } : false,
    }),
  );

  if (env.NODE_ENV !== 'production') {
    setupSwaggerUi(app); // http://localhost:<PORT>/docs
  }

  await app.listen(env.PORT);
}

void bootstrap();
