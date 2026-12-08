import { problemSchema } from '@cz/contracts';
import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import { z } from 'zod';

const PROBLEM_REF = { $ref: '#/components/schemas/Problem' };

function validateOperation(operation: Record<string, unknown>, ids: Set<string>): void {
  const responses = operation.responses as Record<string, unknown> | undefined;
  const operationId = operation.operationId as string | undefined;
  if (!responses) return;
  if (responses.default) throw new Error(`${operationId}: give @ZodResponse an explicit status`);
  if (ids.has(operationId!)) throw new Error(`${operationId}: handler names must be unique across controllers`);
  ids.add(operationId!);
  responses.default = { description: 'Problem', content: { 'application/problem+json': { schema: PROBLEM_REF } } };
}

function validateAndEnrichOperations(paths: OpenAPIObject['paths']): void {
  const ids = new Set<string>();
  for (const path of Object.keys(paths)) {
    if (path.startsWith('/v1/v1/')) {
      throw new Error(`${path}: drop the v1 from @Controller, the global prefix adds it`);
    }
  }
  for (const item of Object.values(paths)) {
    for (const operation of Object.values(item)) {
      if (operation && typeof operation === 'object') {
        validateOperation(operation as Record<string, unknown>, ids);
      }
    }
  }
}

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder().setTitle('Centuary API').setVersion('1').addBearerAuth().build();
  // Operation ids become generated client method names, so they are the bare handler names and must be unique.
  const raw = SwaggerModule.createDocument(app, config, { operationIdFactory: (_controller, method) => method });
  const doc = cleanupOpenApiDoc(raw, { version: '3.0' });
  const { $schema: _, definitions, ...problem } = z.toJSONSchema(problemSchema, { target: 'openapi-3.0' });
  const hoisted = JSON.stringify({ ...(definitions as object), Problem: problem }).replaceAll('#/definitions/', '#/components/schemas/');
  const schemas = { ...doc.components?.schemas, ...(JSON.parse(hoisted) as object) } as NonNullable<OpenAPIObject['components']>['schemas'];
  doc.components = { ...doc.components, schemas };
  validateAndEnrichOperations(doc.paths);
  return tidySchemaNames(doc);
}

// Generated clients read component keys as class names: drop Dto/_Output suffixes when unique, merge identical input/output copies.
function tidySchemaNames(doc: OpenAPIObject): OpenAPIObject {
  const schemas = doc.components?.schemas ?? {};
  const keys = Object.keys(schemas);
  const tidy = (key: string) => key.replace(/_Output$/, '').replace(/Dto$/, '');
  const same = (a: string, b: string) => JSON.stringify(schemas[a]) === JSON.stringify(schemas[b]);
  const names = new Map(keys.map((key) => [key, keys.every((k) => tidy(k) !== tidy(key) || same(k, key)) ? tidy(key) : key]));
  const json = JSON.stringify(doc).replace(/"#\/components\/schemas\/([^"]+)"/g, (_, key: string) => `"#/components/schemas/${names.get(key) ?? key}"`);
  const renamed = JSON.parse(json) as OpenAPIObject;
  renamed.components!.schemas = Object.fromEntries(Object.entries(renamed.components!.schemas!).map(([key, value]) => [names.get(key) ?? key, value]));
  return renamed;
}
