import { SwaggerModule } from '@nestjs/swagger';
import { loadEnv } from './config/env.js';
import { createOpenApiDocument } from './docs.js';
import { createServer } from './server.js';

const env = loadEnv();
const app = await createServer();
SwaggerModule.setup('docs', app, createOpenApiDocument(app));
await app.listen({ port: env.PORT, host: '0.0.0.0' });
