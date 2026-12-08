import { randomUUID } from 'node:crypto';
import type { Catalog, ImageUpload, ImageUploadInput, Product, ProductInput, ProductPage, ProductQuery, ProductTallyLists, TallyPrice } from '@cz/contracts';
import { widthOptions } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, ilike, isNull, or, sql, type SQL } from 'drizzle-orm';
import { AuditService, changed, created, deleted } from '../../common/audit/audit.service.js';
import { type AuthUser, companyOf, readScope } from '../../common/auth/tokens.service.js';
import { AppError, fieldConflict, isUniqueViolation, notFound } from '../../common/errors/app-error.js';
import { PRODUCT_IMAGES, StorageService } from '../../common/storage/storage.service.js';
import { enqueue } from '../../common/tally-outbox/tally-outbox.js';
import type { Db, DbOrTx, Tx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { cartItems, categories, companies, products, stockCategories } from '../../database/schema/index.js';
import { stockStatusFor } from '../tally/tally-ingest.service.js';
import { CategoriesService } from './categories.service.js';
import { StockCategoriesService } from './stock-categories.service.js';

const MODULE = 'Products';
const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;

type ProductRow = typeof products.$inferSelect;

// What a Tally stock item holds: the Short number stays on the platform, the Sort no. goes in as its Part No.
// Turning Batch on or off is one of these, so the switch alone re-pushes the item. So is the price, which goes into the
// price level the books hold for the item.
const tallyView = (p: typeof products.$inferSelect) => ({
  name: p.name,
  sortNo: p.sortNo,
  // The Width goes to Tally's Dimension, so a change to it is something Tally must hear about.
  wth: p.wth,
  // So does the benchmark: it is Tally's Re-order Level.
  benchmark: p.benchmark,
  tallyCategory: p.tallyCategory,
  unit: p.unit,
  price: p.price,
  gstRate: p.gstRate,
  description: p.description,
  categoryId: p.categoryId,
  batchEnabled: p.batchEnabled,
});

@Injectable()
export class ProductsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly categories: CategoriesService,
    private readonly tallyCategories: StockCategoriesService,
    private readonly storage: StorageService,
    private readonly audit: AuditService,
  ) {}

  async list(query: ProductQuery, viewer: AuthUser): Promise<ProductPage> {
    const where = and(eq(products.companyId, companyOf(viewer)), ...this.filters(query));
    const [rows, [total]] = await Promise.all([
      this.db.select().from(products).where(where).orderBy(desc(products.createdAt), asc(products.shortNo)).offset(query.offset).limit(query.limit),
      this.db.select({ n: count() }).from(products).where(where),
    ]);
    return { items: rows.map((row) => this.toProduct(row, viewer)), total: total?.n ?? 0 };
  }

  async tallyLists(viewer: AuthUser): Promise<ProductTallyLists> {
    // Tally's categories are masters of their own now: the form offers what the books hold, under the name Tally gives them today.
    const { items } = await this.tallyCategories.list(viewer);
    const [company] = await this.db.select({ lastSyncAt: companies.lastSyncAt }).from(companies).where(eq(companies.id, companyOf(viewer)));
    return { stockCategories: items.map((item) => item.name), fetchedAt: company?.lastSyncAt?.toISOString() ?? null };
  }

  async get(id: string, viewer: AuthUser) {
    return this.toProduct(await this.find(this.db, id, companyOf(viewer)), viewer);
  }

  // The stock category master the chosen name is, when Tally has one by that name: this link is what a rename there follows.
  private async stockCategoryId(db: DbOrTx, companyId: string, name: string) {
    const [row] = await db
      .select({ id: stockCategories.id })
      .from(stockCategories)
      .where(and(eq(stockCategories.companyId, companyId), isNull(stockCategories.deletedAt), sql`lower(${stockCategories.name}) = ${name.trim().toLowerCase()}`))
      .limit(1);
    return row?.id ?? null;
  }

  create(actor: AuthUser, input: ProductInput): Promise<Product> {
    return this.write(async (tx) => {
      const companyId = companyOf(actor);
      await this.check(tx, companyId, input, null);
      const imagePath = input.imagePaths[0] ?? input.imagePath ?? null;
      const stockStatus = stockStatusFor(0, input.benchmark);
      const [row] = await tx
        .insert(products)
        .values({ ...input, stockStatus, tallyCategoryId: await this.stockCategoryId(tx, companyId, input.tallyCategory), imagePath, companyId, stockManual: false })
        .returning();
      await enqueue(tx, companyId, 'stock_item', row!.id);
      await this.audit.record(tx, actor, created(MODULE, input.shortNo));
      return this.toProduct(row!, actor);
    });
  }

  async update(actor: AuthUser, id: string, input: ProductInput): Promise<Product> {
    let replacedImages: string[] = [];
    const product = await this.write(async (tx) => {
      const before = await this.find(tx, id, companyOf(actor));
      await this.check(tx, before.companyId, input, before.imagePath);
      const imagePath = input.imagePaths[0] ?? input.imagePath ?? null;
      const calculated = before.stockQty != null ? stockStatusFor(Number(before.stockQty), input.benchmark) : null;
      const isManual = calculated != null ? input.stockStatus !== calculated : false;
      const stockStatus = input.stockStatus;
      // The batch name is Tally's, so a save changes only the switch and never rewrites it.
      const [row] = await tx
        .update(products)
        .set({
          ...input,
          stockStatus,
          tallyCategoryId: await this.stockCategoryId(tx, before.companyId, input.tallyCategory),
          imagePath,
          stockManual: isManual,
        })
        .where(eq(products.id, id))
        .returning();
      // Only what a Tally stock item holds is written back; stock and pictures stay on the platform.
      if (changed(MODULE, '', tallyView(before), tallyView(row!))) await enqueue(tx, before.companyId, 'stock_item', id);
      await this.audit.record(tx, actor, changed(MODULE, input.shortNo, await this.auditView(tx, before), await this.auditView(tx, row!)));
      // Any previously stored path that is no longer in the new array should be deleted from storage.
      const newPaths = new Set(input.imagePaths);
      replacedImages = (before.imagePaths ?? (before.imagePath ? [before.imagePath] : [])).filter((p) => !newPaths.has(p));
      return this.toProduct(row!, actor);
    });
    await Promise.all(replacedImages.map((p) => this.storage.remove(PRODUCT_IMAGES, p)));
    return product;
  }

  setActive(actor: AuthUser, id: string, active: boolean): Promise<Product> {
    return this.db.transaction(async (tx) => {
      const before = await this.find(tx, id, companyOf(actor));
      const [row] = await tx.update(products).set({ active }).where(eq(products.id, id)).returning();
      if (!active) await this.dropFromCarts(tx, id);
      await this.audit.record(tx, actor, changed(MODULE, before.shortNo, { active: before.active }, { active }, 'Activate/Deactivate'));
      return this.toProduct(row!, actor);
    });
  }

  setCategory(actor: AuthUser, id: string, categoryId: string | null): Promise<Product> {
    return this.db.transaction(async (tx) => {
      const before = await this.find(tx, id, companyOf(actor));
      const category = categoryId ? await this.categories.find(tx, categoryId, before.companyId) : null;
      const [row] = await tx.update(products).set({ categoryId }).where(eq(products.id, id)).returning();
      await enqueue(tx, before.companyId, 'stock_item', id);
      const name = async (value: string | null) => (value ? (await this.categories.find(tx, value, before.companyId)).name : 'Uncategorised');
      await this.audit.record(tx, actor, changed(MODULE, before.shortNo, { category: await name(before.categoryId) }, { category: category?.name ?? 'Uncategorised' }));
      return this.toProduct(row!, actor);
    });
  }

  remove(actor: AuthUser, id: string) {
    return this.db.transaction(async (tx) => {
      const product = await this.find(tx, id, companyOf(actor));
      await tx.update(products).set({ deletedAt: new Date() }).where(eq(products.id, id));
      await this.dropFromCarts(tx, id);
      await enqueue(tx, product.companyId, 'stock_item', id, 'delete');
      await this.audit.record(tx, actor, deleted(MODULE, product.shortNo));
    });
  }

  // The apps only offer active fabrics, newest first: an agent's from the company they work in, a customer's from every assigned company as one list.
  async catalog(viewer: AuthUser): Promise<Catalog> {
    const [categoryRows, rows] = await Promise.all([
      this.db
        .select({ id: categories.id, name: categories.name })
        .from(categories)
        .where(and(readScope(viewer, categories.companyId), isNull(categories.deletedAt)))
        .orderBy(asc(categories.sort), asc(categories.createdAt)),
      this.db
        .select()
        .from(products)
        .where(and(readScope(viewer, products.companyId), isNull(products.deletedAt), eq(products.active, true)))
        .orderBy(desc(products.createdAt), asc(products.shortNo)),
    ]);
    const items = rows.map((row) => ({
      ...this.pickBaseProductFields(row),
      imageUrl: row.imagePath ? this.storage.publicUrl(PRODUCT_IMAGES, row.imagePath) : null,
    }));
    return { categories: categoryRows, products: items, widths: widthOptions(items) };
  }

  async imageUpload(input: ImageUploadInput): Promise<ImageUpload> {
    const path = `products/${randomUUID()}.${EXTENSIONS[input.contentType]}`;
    return { uploadUrl: await this.storage.uploadUrl(PRODUCT_IMAGES, path, input.contentType), path, url: this.storage.publicUrl(PRODUCT_IMAGES, path) };
  }

  private filters(query: ProductQuery): SQL[] {
    const where: SQL[] = [isNull(products.deletedAt)];
    if (query.q) where.push(or(ilike(products.name, `%${query.q}%`), ilike(products.shortNo, `%${query.q}%`))!);
    if (query.categoryId) where.push(query.categoryId === 'none' ? isNull(products.categoryId) : eq(products.categoryId, query.categoryId));
    if (query.stock) where.push(eq(products.stockStatus, query.stock));
    if (query.active) where.push(eq(products.active, query.active === 'active'));
    return where;
  }

  // A new image must be one of our presigned uploads that actually arrived in the bucket.
  private async check(db: DbOrTx, companyId: string, input: ProductInput, currentImage: string | null) {
    if (input.categoryId) await this.categories.find(db, input.categoryId, companyId);
    const image = input.imagePath;
    if (image && image !== currentImage && !(image.startsWith('products/') && (await this.storage.exists(PRODUCT_IMAGES, image))))
      throw new AppError('validation_failed', 400, 'Upload the image again.', [{ path: 'imagePath', message: 'Upload the image again' }]);
    // Validate each extra image in the array
    const existsResults = await Promise.all(
      input.imagePaths.map((path) => {
        if (!path) return Promise.resolve(true);
        if (!path.startsWith('products/')) return Promise.resolve(false);
        return this.storage.exists(PRODUCT_IMAGES, path);
      }),
    );
    for (const [i, ok] of existsResults.entries()) {
      if (!ok) {
        throw new AppError('validation_failed', 400, 'Upload the image again.', [{ path: `imagePaths.${i}`, message: 'Upload the image again' }]);
      }
    }
  }

  private async write<T>(run: (tx: Tx) => Promise<T>): Promise<T> {
    try {
      return await this.db.transaction(run);
    } catch (error) {
      if (isUniqueViolation(error)) throw fieldConflict('shortNo', 'Another product already uses this short number');
      throw error;
    }
  }

  // Carts only ever hold fabrics a party can still order.
  private dropFromCarts(tx: Tx, productId: string) {
    return tx.delete(cartItems).where(eq(cartItems.productId, productId));
  }

  // A product of another company is as absent as a deleted one.
  private async find(db: DbOrTx, id: string, companyId: string) {
    const [row] = await db
      .select()
      .from(products)
      .where(and(eq(products.id, id), eq(products.companyId, companyId), isNull(products.deletedAt)));
    if (!row) throw notFound('Product');
    return row;
  }

  private async auditView(db: DbOrTx, row: ProductRow) {
    const [category] = row.categoryId ? await db.select({ name: categories.name }).from(categories).where(eq(categories.id, row.categoryId)) : [];
    return {
      name: row.name,
      shortNo: row.shortNo,
      category: category?.name ?? 'Uncategorised',
      wth: row.wth,
      unit: row.unit,
      price: row.price,
      gst: row.gstRate,
      batchEnabled: row.batchEnabled,
      batch: row.batch,
      sortNo: row.sortNo,
      tallyCategory: row.tallyCategory,
      benchmark: row.benchmark,
      stock: row.stockStatus,
      active: row.active,
      desc: row.description,
      colors: row.colors,
      sizes: row.sizes,
      gsm: row.gsm,
      image: row.imagePath,
    };
  }

  private pickBaseProductFields(row: ProductRow) {
    return {
      id: row.id,
      shortNo: row.shortNo,
      name: row.name,
      categoryId: row.categoryId,
      wth: row.wth,
      unit: row.unit,
      price: row.price,
      gstRate: row.gstRate,
      batchEnabled: row.batchEnabled,
      batch: row.batch,
      colors: row.colors,
      sizes: row.sizes,
      gsm: row.gsm,
      description: row.description,
    };
  }

  private toProduct(row: ProductRow, viewer: AuthUser): Product {
    const isAdmin = viewer.role === 'admin';
    const stockQty = isAdmin && row.stockQty != null ? Number(row.stockQty) : null;
    return {
      ...this.pickBaseProductFields(row),
      sortNo: row.sortNo,
      tallyCategory: row.tallyCategory,
      tallyName: row.tallyName,
      benchmark: row.benchmark,
      stockQty: isAdmin ? stockQty : undefined,
      stockStatus: isAdmin ? row.stockStatus : undefined,
      tallyPrices: isAdmin ? (row.tallyPrices as TallyPrice[]) : undefined,
      tallyPriceLevel: isAdmin ? row.tallyPriceLevel : undefined,
      active: row.active,
      gsm: row.gsm,
      description: row.description,
      imagePath: row.imagePath,
      imagePaths: row.imagePaths ?? (row.imagePath ? [row.imagePath] : []),
      imageUrl: row.imagePath ? this.storage.publicUrl(PRODUCT_IMAGES, row.imagePath) : null,
    };
  }
}
