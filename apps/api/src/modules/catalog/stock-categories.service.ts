import type { StockCategory, StockCategoryInput, StockCategoryList } from '@cz/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, isNull, sql } from 'drizzle-orm';
import { AuditService, changed, created, deleted } from '../../common/audit/audit.service.js';
import { type AuthUser, companyOf } from '../../common/auth/tokens.service.js';
import { AppError, notFound } from '../../common/errors/app-error.js';
import { enqueue } from '../../common/tally-outbox/tally-outbox.js';
import type { Db, DbOrTx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { products, stockCategories } from '../../database/schema/index.js';

const MODULE = 'Stock categories';
const lower = (value: string) => value.trim().toLowerCase();

@Injectable()
export class StockCategoriesService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
  ) {}

  // A product holds its category as the name Tally gives it, so the name is what counts its products.
  async list(viewer: AuthUser): Promise<StockCategoryList> {
    const companyId = companyOf(viewer);
    const [rows, counts] = await Promise.all([
      this.db
        .select({ id: stockCategories.id, name: stockCategories.name })
        .from(stockCategories)
        .where(and(eq(stockCategories.companyId, companyId), isNull(stockCategories.deletedAt)))
        .orderBy(asc(stockCategories.name)),
      this.db
        .select({ name: sql<string>`lower(${products.tallyCategory})`, n: count() })
        .from(products)
        .where(and(eq(products.companyId, companyId), isNull(products.deletedAt)))
        .groupBy(sql`lower(${products.tallyCategory})`),
    ]);
    const countsByName = new Map(counts.map((row) => [row.name, Number(row.n)]));
    return { items: rows.map((row) => ({ id: row.id, name: row.name, productCount: countsByName.get(row.name.toLowerCase()) ?? 0 })) };
  }

  // A category added here is written into Tally by the connector, unless Tally already has one by that name.
  create(actor: AuthUser, input: StockCategoryInput): Promise<StockCategory> {
    return this.db.transaction(async (tx) => {
      const companyId = companyOf(actor);
      const name = input.name.trim();
      const [taken] = await tx
        .select({ id: stockCategories.id })
        .from(stockCategories)
        .where(and(eq(stockCategories.companyId, companyId), isNull(stockCategories.deletedAt), sql`lower(${stockCategories.name}) = ${lower(name)}`));
      if (taken) throw new AppError('conflict', 409, `A stock category called ${name} already exists`);
      const [row] = await tx.insert(stockCategories).values({ companyId, name }).returning();
      // A fabric already filed under that name joins the category, so a later rename reaches it.
      const filed = await tx
        .update(products)
        .set({ tallyCategoryId: row!.id })
        .where(and(eq(products.companyId, companyId), isNull(products.tallyCategoryId), sql`lower(${products.tallyCategory}) = ${lower(name)}`))
        .returning({ id: products.id });
      await enqueue(tx, companyId, 'stock_category', row!.id);
      await this.audit.record(tx, actor, created(MODULE, name));
      return { id: row!.id, name: row!.name, productCount: filed.length };
    });
  }

  // A rename reaches Tally and every fabric filed under the category, since a product holds the category by its name.
  update(actor: AuthUser, id: string, input: StockCategoryInput): Promise<StockCategory> {
    return this.db.transaction(async (tx) => {
      const companyId = companyOf(actor);
      const before = await this.find(tx, id, companyId);
      const name = input.name.trim();
      if (name === before.name) return before;
      const [taken] = await tx
        .select({ id: stockCategories.id })
        .from(stockCategories)
        .where(and(eq(stockCategories.companyId, companyId), isNull(stockCategories.deletedAt), sql`lower(${stockCategories.name}) = ${lower(name)}`));
      if (taken) throw new AppError('conflict', 409, `A stock category called ${name} already exists`);
      await tx.update(stockCategories).set({ name }).where(eq(stockCategories.id, id));
      await tx.update(products).set({ tallyCategory: name }).where(and(eq(products.companyId, companyId), eq(products.tallyCategoryId, id)));
      await enqueue(tx, companyId, 'stock_category', id);
      await this.audit.record(tx, actor, changed(MODULE, name, { name: before.name }, { name }, 'Tally sync — stock category'));
      return { ...before, name };
    });
  }

  remove(actor: AuthUser, id: string) {
    return this.db.transaction(async (tx) => {
      const companyId = companyOf(actor);
      const category = await this.find(tx, id, companyId);
      if (category.productCount > 0)
        throw new AppError('conflict', 409, `Move its ${category.productCount} product${category.productCount === 1 ? '' : 's'} to another category first`);
      await tx.update(stockCategories).set({ deletedAt: new Date() }).where(eq(stockCategories.id, id));
      await enqueue(tx, companyId, 'stock_category', id, 'delete');
      await this.audit.record(tx, actor, deleted(MODULE, category.name));
    });
  }

  async find(db: DbOrTx, id: string, companyId: string): Promise<StockCategory> {
    const [row] = await db
      .select({ id: stockCategories.id, name: stockCategories.name })
      .from(stockCategories)
      .where(and(eq(stockCategories.id, id), eq(stockCategories.companyId, companyId), isNull(stockCategories.deletedAt)));
    if (!row) throw notFound('Stock category');
    // Counted by name, the way the list counts them: a fabric filed under the category may not carry its link yet.
    const [inUse] = await db
      .select({ n: count() })
      .from(products)
      .where(and(eq(products.companyId, companyId), isNull(products.deletedAt), sql`lower(${products.tallyCategory}) = ${lower(row.name)}`));
    return { ...row, productCount: inUse?.n ?? 0 };
  }
}
