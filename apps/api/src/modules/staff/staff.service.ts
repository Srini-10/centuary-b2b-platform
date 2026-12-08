import type { Credentials, Salesperson, SalespersonInput, SalespersonUpdate, StaffCreated, StaffInput, StaffList, StaffUser } from '@cz/contracts';
import { ROLES } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { AuditService, changed, created } from '../../common/audit/audit.service.js';
import { CredentialsService } from '../../common/auth/credentials.service.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { AppError, fieldConflict, isUniqueViolation, notFound } from '../../common/errors/app-error.js';
import type { Db, DbOrTx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { salespersons, staffProfiles, users } from '../../database/schema/index.js';

const MODULE = 'Staff users';

const staffColumns = {
  id: users.id,
  name: staffProfiles.name,
  email: users.loginId,
  role: staffProfiles.role,
  status: users.status,
  lastLoginAt: users.lastLoginAt,
  mustChangePassword: users.mustChangePassword,
};

type StaffRow = { [K in keyof typeof staffColumns]: (typeof staffColumns)[K]['_']['data'] | null };

const toStaffUser = (row: StaffRow): StaffUser => ({
  id: row.id!,
  name: row.name!,
  email: row.email!,
  role: row.role!,
  status: row.status!,
  lastLoginAt: row.lastLoginAt?.toISOString() ?? null,
  mustChangePassword: row.mustChangePassword!,
});

const auditView = (user: Pick<StaffUser, 'name' | 'email' | 'role'>) => ({ name: user.name, email: user.email, role: ROLES[user.role].label });

@Injectable()
export class StaffService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly credentials: CredentialsService,
    private readonly audit: AuditService,
  ) {}

  async list(): Promise<StaffList> {
    const rows = await this.db.select(staffColumns).from(users).innerJoin(staffProfiles, eq(staffProfiles.userId, users.id)).orderBy(asc(users.createdAt), asc(staffProfiles.role), asc(staffProfiles.name));
    const people = await this.db.select().from(salespersons).orderBy(asc(salespersons.name));
    return { items: rows.map(toStaffUser), salespersons: people.map(({ id, name, active }) => ({ id, name, active })) };
  }

  create(actor: AuthUser, input: StaffInput): Promise<StaffCreated> {
    return this.unique(() =>
      this.db.transaction(async (tx) => {
        const { password, passwordHash } = await this.credentials.temporaryPassword('staff');
        const [user] = await tx.insert(users).values({ kind: 'staff', loginId: input.email, email: input.email, passwordHash }).returning({ id: users.id });
        await tx.insert(staffProfiles).values({ userId: user!.id, name: input.name, role: input.role });
        await this.audit.record(tx, actor, created(MODULE, input.email));
        return { user: await this.find(tx, user!.id), credentials: { loginId: input.email, password } };
      }),
    );
  }

  update(actor: AuthUser, id: string, input: StaffInput): Promise<StaffUser> {
    return this.unique(() =>
      this.db.transaction(async (tx) => {
        const before = await this.find(tx, id);
        if (id === actor.id && input.role !== before.role) throw new AppError('conflict', 409, 'You cannot change your own role.');
        await tx.update(users).set({ loginId: input.email, email: input.email }).where(eq(users.id, id));
        await tx.update(staffProfiles).set({ name: input.name, role: input.role }).where(eq(staffProfiles.userId, id));
        await this.audit.record(tx, actor, changed(MODULE, input.email, auditView(before), auditView(input)));
        return this.find(tx, id);
      }),
    );
  }

  resetPassword(actor: AuthUser, id: string): Promise<Credentials> {
    return this.db.transaction(async (tx) => {
      const user = await this.find(tx, id);
      const password = await this.credentials.resetPassword(tx, id, 'staff');
      await this.audit.record(tx, actor, { module: MODULE, action: 'Reset password', ref: user.email, before: '—', after: 'Temporary password issued' });
      return { loginId: user.email, password };
    });
  }

  setActive(actor: AuthUser, id: string, active: boolean): Promise<StaffUser> {
    if (id === actor.id && !active) throw new AppError('conflict', 409, 'You cannot deactivate your own account.');
    return this.db.transaction(async (tx) => {
      const before = await this.find(tx, id);
      await this.credentials.setActive(tx, id, active);
      await this.audit.record(tx, actor, changed(MODULE, before.email, { status: before.status }, { status: active ? 'active' : 'inactive' }, 'Activate/Deactivate'));
      return this.find(tx, id);
    });
  }

  createSalesperson(actor: AuthUser, input: SalespersonInput): Promise<Salesperson> {
    return this.unique(
      () =>
        this.db.transaction(async (tx) => {
          const [row] = await tx.insert(salespersons).values({ name: input.name }).returning();
          await this.audit.record(tx, actor, created('Salespersons', input.name));
          return { id: row!.id, name: row!.name, active: row!.active };
        }),
      'name',
    );
  }

  updateSalesperson(actor: AuthUser, id: string, input: SalespersonUpdate): Promise<Salesperson> {
    return this.unique(
      () =>
        this.db.transaction(async (tx) => {
          const [before] = await tx.select().from(salespersons).where(eq(salespersons.id, id));
          if (!before) throw notFound('Salesperson');
          const next = { name: input.name, active: input.active };
          const [row] = await tx.update(salespersons).set(next).where(eq(salespersons.id, id)).returning();
          const action = next.active !== before.active ? 'Activate/Deactivate' : 'Update';
          await this.audit.record(tx, actor, changed('Salespersons', next.name, { name: before.name, active: before.active }, next, action));
          return { id: row!.id, name: row!.name, active: row!.active };
        }),
      'name',
    );
  }

  private async find(db: DbOrTx, id: string) {
    const [row] = await db.select(staffColumns).from(users).innerJoin(staffProfiles, eq(staffProfiles.userId, users.id)).where(eq(users.id, id));
    if (!row) throw notFound('Staff user');
    return toStaffUser(row);
  }

  private async unique<T>(write: () => Promise<T>, path = 'email'): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      throw fieldConflict(path, path === 'email' ? 'Someone already signs in with this email' : 'This name is already in the list');
    }
  }
}
