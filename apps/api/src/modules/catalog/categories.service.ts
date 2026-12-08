import type { Category, CategoryInput } from '@cz/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, isNull, max, sql } from 'drizzle-orm';
import { AuditService, changed, created, deleted } from '../../common/audit/audit.service.js';
import { type AuthUser, companyOf } from '../../common/auth/tokens.service.js';
import { AppError, notFound } from '../../common/errors/app-error.js';
import { enqueue } from '../../common/tally-outbox/tally-outbox.js';
import type { Db, DbOrTx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { categories, products } from '../../database/schema/index.js';

const MODULE = 'Categories';

@Injectable()
export class CategoriesService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
  ) {}

  async list(viewer: AuthUser): Promise<{ items: Category[]; uncategorised: number }> {
    const companyId = companyOf(viewer);
    const productCount = this.db
      .select({ categoryId: products.categoryId, n: count().as('n') })
      .from(products)
      .where(and(eq(products.companyId, companyId), isNull(products.deletedAt)))
      .groupBy(products.categoryId)
      .as('product_count');
    const rows = await this.db
      .select({ id: categories.id, name: categories.name, description: categories.description, productCount: sql<number>`coalesce(${productCount.n}, 0)::int` })
      .from(categories)
      .leftJoin(productCount, eq(productCount.categoryId, categories.id))
      .where(and(eq(categories.companyId, companyId), isNull(categories.deletedAt)))
      .orderBy(asc(categories.sort), asc(categories.createdAt));
    const [loose] = await this.db
      .select({ n: count() })
      .from(products)
      .where(and(eq(products.companyId, companyId), isNull(products.categoryId), isNull(products.deletedAt)));
    return { items: rows, uncategorised: loose?.n ?? 0 };
  }

  create(actor: AuthUser, input: CategoryInput): Promise<Category> {
    return this.db.transaction(async (tx) => {
      const companyId = companyOf(actor);
      const [last] = await tx.select({ sort: max(categories.sort) }).from(categories).where(eq(categories.companyId, companyId));
      const [row] = await tx
        .insert(categories)
        .values({ ...input, companyId, sort: (last?.sort ?? -1) + 1 })
        .returning();
      await enqueue(tx, companyId, 'stock_group', row!.id);
      await this.audit.record(tx, actor, created(MODULE, input.name));
      return { id: row!.id, name: row!.name, description: row!.description, productCount: 0 };
    });
  }

  update(actor: AuthUser, id: string, input: CategoryInput): Promise<Category> {
    return this.db.transaction(async (tx) => {
      const companyId = companyOf(actor);
      const before = await this.find(tx, id, companyId);
      await tx.update(categories).set(input).where(eq(categories.id, id));
      if (input.name !== before.name) await enqueue(tx, companyId, 'stock_group', id);
      await this.audit.record(tx, actor, changed(MODULE, input.name, { name: before.name, description: before.description }, input));
      return { ...before, ...input };
    });
  }

  remove(actor: AuthUser, id: string) {
    return this.db.transaction(async (tx) => {
      const companyId = companyOf(actor);
      const category = await this.find(tx, id, companyId);
      if (category.productCount > 0)
        throw new AppError('conflict', 409, `Move its ${category.productCount} product${category.productCount === 1 ? '' : 's'} to another category first`);
      await tx.update(categories).set({ deletedAt: new Date() }).where(eq(categories.id, id));
      await enqueue(tx, companyId, 'stock_group', id, 'delete');
      await this.audit.record(tx, actor, deleted(MODULE, category.name));
    });
  }

  async find(db: DbOrTx, id: string, companyId: string): Promise<Category> {
    const [row] = await db
      .select({ id: categories.id, name: categories.name, description: categories.description })
      .from(categories)
      .where(and(eq(categories.id, id), eq(categories.companyId, companyId), isNull(categories.deletedAt)));
    if (!row) throw notFound('Category');
    const [inUse] = await db
      .select({ n: count() })
      .from(products)
      .where(and(eq(products.categoryId, id), isNull(products.deletedAt)));
    return { ...row, productCount: inUse?.n ?? 0 };
  }
}
