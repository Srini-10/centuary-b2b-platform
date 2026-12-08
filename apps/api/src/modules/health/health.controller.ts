import { healthSchema } from '@cz/contracts';
import { Controller, Get, Inject, Logger, Res } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { sql } from 'drizzle-orm';
import type { FastifyReply } from 'fastify';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Public } from '../../common/auth/decorators.js';
import type { Db } from '../../database/client.js';
import { DB } from '../../database/database.module.js';

class HealthDto extends createZodDto(healthSchema) {}

async function check(db: Db, logger: Logger) {
  const state = await db.execute(sql`select 1`).then(
    () => 'ok' as const,
    (error: unknown) => {
      logger.warn(`Database check failed: ${error instanceof Error ? error.message : String(error)}`);
      return 'down' as const;
    },
  );
  return { status: 'ok' as const, db: state, time: new Date().toISOString() };
}

// Liveness: the process answers, whatever the database's state, so a probe never restarts it during a database outage.
@ApiTags('health')
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @Get()
  @ZodResponse({ status: 200, type: HealthDto })
  health() {
    return check(this.db, this.logger);
  }
}

// Readiness, for uptime monitors: 503 while the database can't be reached. Kept out of the app's tags.
@ApiTags('ops')
@Controller('health')
export class ReadinessController {
  private readonly logger = new Logger(ReadinessController.name);

  constructor(@Inject(DB) private readonly db: Db) {}

  @Public()
  @Get('ready')
  @ZodResponse({ status: 200, type: HealthDto })
  @ApiResponse({ status: 503, description: 'The database is unreachable; the body is the same health report' })
  async readiness(@Res({ passthrough: true }) reply: FastifyReply) {
    const health = await check(this.db, this.logger);
    if (health.db === 'down') void reply.status(503);
    return health;
  }
}
