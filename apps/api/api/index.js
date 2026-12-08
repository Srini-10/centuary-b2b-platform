import Module from 'node:module';
import { fileURLToPath } from 'node:url';
import * as swagger from '@nestjs/swagger';

// Vercel starts Node with require(esm) turned off, so nestjs-zod's require of the ESM-only Swagger is handed the module already imported here.
const swaggerFile = Module.createRequire(fileURLToPath(import.meta.resolve('nestjs-zod'))).resolve('@nestjs/swagger');
Module._cache[swaggerFile] = Object.assign(new Module(swaggerFile), { filename: swaggerFile, loaded: true, exports: swagger });

// Vercel runs the API as one function: Nest starts once per instance and Fastify answers each request.
const ready = import('../dist/server.js').then(async ({ createServer }) => {
  const app = await createServer();
  await app.init();
  const fastify = app.getHttpAdapter().getInstance();
  await fastify.ready();
  return fastify;
});

export default async function handler(req, res) {
  (await ready).server.emit('request', req, res);
}
