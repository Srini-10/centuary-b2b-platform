import type { ReminderSettingsInput } from '@cz/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { Db, DbOrTx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { settings } from '../../database/schema/index.js';

export interface Reminders {
  remindersOn: boolean;
  reminderDays: number;
}

// A company's settings row; its credit period sets every reminder and late-payment figure of that company.
@Injectable()
export class SettingsService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async reminders(companyId: string, db: DbOrTx = this.db): Promise<Reminders> {
    const [row] = await db.select({ remindersOn: settings.remindersOn, reminderDays: settings.reminderDays }).from(settings).where(eq(settings.companyId, companyId));
    return row ?? { remindersOn: true, reminderDays: 30 };
  }

  async setReminders(db: DbOrTx, companyId: string, input: ReminderSettingsInput): Promise<Reminders> {
    await db.insert(settings).values({ companyId, ...input }).onConflictDoUpdate({ target: settings.companyId, set: input });
    return input;
  }
}
