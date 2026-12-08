import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, isNull, or } from 'drizzle-orm';
import type { Db, DbOrTx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { notifications } from '../../database/schema/notifications.js';

@Injectable()
export class NotificationsService {
  constructor(@Inject(DB) private readonly db: Db) {}

  // Written in the caller's transaction, so a rolled-back change leaves no notification behind.
  async notify(db: DbOrTx, companyId: string, userId: string | null, title: string, message: string, icon = 'BellRing', link: string | null = null) {
    await db.insert(notifications).values({ companyId, userId, title, message, icon, link });
  }

  async list(companyId: string, userId: string) {
    const visible = and(eq(notifications.companyId, companyId), or(eq(notifications.userId, userId), isNull(notifications.userId)));
    const [items, [unread]] = await Promise.all([
      this.db
        .select({
          id: notifications.id,
          title: notifications.title,
          message: notifications.message,
          icon: notifications.icon,
          link: notifications.link,
          read: notifications.read,
          createdAt: notifications.createdAt,
        })
        .from(notifications)
        .where(visible)
        .orderBy(desc(notifications.createdAt))
        .limit(50),
      this.db.select({ n: count() }).from(notifications).where(and(visible, eq(notifications.read, false))),
    ]);
    return {
      items: items.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
      unreadCount: unread?.n ?? 0,
    };
  }

  async markAsRead(companyId: string, userId: string) {
    await this.db
      .update(notifications)
      .set({ read: true })
      .where(and(eq(notifications.companyId, companyId), or(eq(notifications.userId, userId), isNull(notifications.userId)), eq(notifications.read, false)));
  }
}
