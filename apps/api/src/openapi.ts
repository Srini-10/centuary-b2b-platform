import { writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';
import { createOpenApiDocument } from './docs.js';

// Preview mode builds the route graph without instantiating providers, so no database or secrets are needed.
const app = await NestFactory.create(AppModule, new FastifyAdapter(), { preview: true, logger: false });
app.setGlobalPrefix('v1');
writeFileSync(new URL('../openapi.json', import.meta.url), JSON.stringify(createOpenApiDocument(app), null, 2) + '\n');
await app.close();
