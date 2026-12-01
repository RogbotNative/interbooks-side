import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';

/**
 * Builds the OpenAPI document from the live route metadata. `pnpm gen:client` turns it into
 * @bookz/api-client, so it must stay deterministic (no timestamps, no environment values).
 */
export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('InterBooks Café API')
    .setDescription(
      'Contract for the InterBooks Café admin web and mobile apps. Generated from the NestJS routes; do not edit by hand.',
    )
    .setVersion('1')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    // Client hook names come from method names (getHealth → useGetHealth),
    // so controller method names must be unique across the whole API.
    operationIdFactory: (_controllerKey: string, methodKey: string) => methodKey,
  });

  return cleanupOpenApiDoc(document);
}

/** Interactive docs at /docs (never enabled in production). */
export function setupSwaggerUi(app: INestApplication): void {
  SwaggerModule.setup('docs', app, buildOpenApiDocument(app));
}
