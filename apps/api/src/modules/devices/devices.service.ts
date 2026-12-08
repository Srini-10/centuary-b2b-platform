import { Inject, Injectable } from '@nestjs/common';
import { and, eq, max } from 'drizzle-orm';
import { AuditService } from '../../common/audit/audit.service.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { AppError, notFound } from '../../common/errors/app-error.js';
import type { Db } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { deviceCounters, devices, orders } from '../../database/schema/index.js';

@Injectable()
export class DevicesService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
  ) {}

  // Startup query: returns highest counter used by this device for given FY
  async getHighestCounter(deviceCode: string, fy: string) {
    const [device] = await this.db.select().from(devices).where(eq(devices.deviceCode, deviceCode));
    if (!device) throw notFound('Device');

    if (device.status === 'revoked') {
      throw new AppError('forbidden', 403, `Device ${deviceCode} has been revoked. Contact admin.`);
    }

    // 1. Check last_counter in device_counters
    const [counterRow] = await this.db
      .select({ lastCounter: deviceCounters.lastCounter })
      .from(deviceCounters)
      .where(and(eq(deviceCounters.deviceId, device.id), eq(deviceCounters.fy, fy)));

    // 2. Also check max counter from actual orders table
    const [orderMax] = await this.db
      .select({ maxCounter: max(orders.counter) })
      .from(orders)
      .where(and(eq(orders.deviceId, device.id), eq(orders.fy, fy)));

    const highest = Math.max(counterRow?.lastCounter ?? 0, orderMax?.maxCounter ?? 0);
    return {
      deviceId: device.id,
      deviceCode: device.deviceCode,
      fy,
      highestCounter: highest,
    };
  }

  // Register device for company, idempotent
  async register(actor: AuthUser, input: { companyId: string; deviceCode: string; name: string }) {
    if (input.deviceCode.trim().toUpperCase() === 'WEB') {
      throw new AppError('validation_failed', 400, 'Device code "WEB" is reserved for server-assigned web admin vouchers.');
    }

    const [device] = await this.db
      .insert(devices)
      .values({
        companyId: input.companyId,
        deviceCode: input.deviceCode,
        name: input.name,
        status: 'active',
        registeredBy: actor.id,
      })
      .onConflictDoUpdate({
        target: [devices.companyId, devices.deviceCode],
        set: {
          name: input.name,
          updatedAt: new Date(),
        },
      })
      .returning();

    await this.audit.record(this.db, actor, {
      module: 'devices',
      action: 'register_device',
      ref: input.deviceCode,
      before: '—',
      after: `Registered device ${input.name} (${input.deviceCode})`,
    });

    return device;
  }
}
