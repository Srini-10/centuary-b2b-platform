import type { PayStatus } from './enums.js';

const DAY = 86400000;

export type ReminderTone = 'overdue' | 'urgent' | 'soon' | 'ok';

export interface Reminder {
  days: number;
  left: number;
  tone: ReminderTone;
  text: string;
  dueAt: string;
  amount: number;
}

function determineTone(left: number): ReminderTone {
  if (left < 0) return 'overdue';
  if (left <= 1) return 'urgent';
  if (left <= 3) return 'soon';
  return 'ok';
}

function determineReminderText(left: number): string {
  if (left < 0) {
    const overdue = Math.abs(left);
    return `${overdue} day${overdue === 1 ? '' : 's'} overdue`;
  }
  if (left === 0) return 'Due today';
  if (left === 1) return '1 day left';
  return `${left} days left`;
}

export function reminderFor(
  inv: { payStatus: PayStatus; date: string; total: number; paid: number } | null,
  reminderDays: number,
  now: number,
): Reminder | null {
  if (!inv || inv.payStatus === 'Verified' || inv.payStatus === 'Closed' || inv.paid >= inv.total) return null;
  const days = reminderDays || 30;
  const due = new Date(inv.date).getTime() + days * DAY;
  const left = Math.ceil((due - now) / DAY);
  const tone = determineTone(left);
  const text = determineReminderText(left);
  return { days, left, tone, text, dueAt: new Date(due).toISOString(), amount: inv.total - inv.paid };
}
