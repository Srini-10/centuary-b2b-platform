import { GST_RATES, STOCK_STATUSES, UNITS } from '@cz/domain';
import { z } from 'zod';
import { nullableDateTime, nullableText, pageOf, pageQuerySchema } from './common.js';
import { tallyPriceSchema } from './tally.js';

export const unitSchema = z.enum(UNITS).meta({ id: 'Unit' });
const stockStatusSchema = z.enum(STOCK_STATUSES).meta({ id: 'StockStatus' });

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export const categorySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string(),
  productCount: z.number().int(),
});
export type Category = z.infer<typeof categorySchema>;

// Products unticked in the category form sit in no category; the product filter offers them when there are any.
export const categoryListSchema = z.object({ items: z.array(categorySchema), uncategorised: z.number().int() });
export type CategoryList = z.infer<typeof categoryListSchema>;

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(80),
  description: z.string().trim().max(400),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const productCategoryInputSchema = z.object({ categoryId: z.uuid().nullable() });

// Tally's stock categories, read as masters: a product's Category is the name of one of these, and a rename in Tally follows it.
export const stockCategorySchema = z.object({ id: z.uuid(), name: z.string(), productCount: z.number().int() });
export type StockCategory = z.infer<typeof stockCategorySchema>;
export const stockCategoryListSchema = z.object({ items: z.array(stockCategorySchema) });
export type StockCategoryList = z.infer<typeof stockCategoryListSchema>;
// A Tally stock category the office adds or renames from the platform; the connector writes it into each enabled company.
export const stockCategoryInputSchema = z.object({ name: z.string().trim().min(1, 'Category name is required').max(80) });
export type StockCategoryInput = z.infer<typeof stockCategoryInputSchema>;

export const productSchema = z.object({
  id: z.uuid(),
  shortNo: z.string(),
  name: z.string(),
  categoryId: z.uuid().nullable(),
  wth: z.number(),
  unit: unitSchema,
  price: z.number(),
  gstRate: z.number(),
  // Only the Batch switch is set on the platform; the batch name is Tally's own, so it is never typed here.
  batchEnabled: z.boolean(),
  batch: z.string(),
  // Sent to Tally with the stock item (its Part No.), and the Tally stock category the item is filed under.
  sortNo: z.string(),
  tallyCategory: z.string(),
  // The Tally stock item this product is, once the connector has linked or created it.
  tallyName: nullableText(),
  benchmark: z.number().int(),
  // Closing balance quantity synced from Tally.
  stockQty: z.number().nullable().optional(),
  // Stock is the office's business: only admins receive it.
  stockStatus: stockStatusSchema.optional(),
  // The rates Tally's item holds, as last read, and the price level the platform's own price writes back to ('' is the item's
  // selling price). Also the office's business, so only admins receive them.
  tallyPrices: z.array(tallyPriceSchema).optional(),
  tallyPriceLevel: z.string().optional(),
  active: z.boolean(),
  colors: z.array(z.string()),
  sizes: z.array(z.string()),
  gsm: z.array(z.number().int()),
  description: z.string(),
  imagePath: nullableText(),
  imagePaths: z.array(z.string().max(200)).max(5),
  imageUrl: nullableText(),
});
export type Product = z.infer<typeof productSchema>;

export const productPageSchema = pageOf(productSchema);
export type ProductPage = z.infer<typeof productPageSchema>;

export const productQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
  // "none" lists the products whose category was unticked in the category form.
  categoryId: z.union([z.uuid(), z.literal('none')]).optional(),
  stock: stockStatusSchema.optional(),
  active: z.enum(['active', 'inactive']).optional(),
});
export type ProductQuery = z.infer<typeof productQuerySchema>;

const unique = <T extends z.ZodType<string | number>>(item: T) =>
  z
    .array(item)
    .max(50)
    .refine(
      (list) => new Set(list.map((v) => String(v).toLowerCase())).size === list.length,
      'Each option can be added once',
    );

export const productInputSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(120),
  shortNo: z.string().trim().min(1, 'Short number is required').max(40),
  categoryId: z.uuid().nullable(),
  wth: z.number().min(0).max(999),
  unit: unitSchema,
  price: z.number().gt(0, 'Enter a price above ₹0').max(10_000_000),
  gstRate: z.number().refine((rate) => (GST_RATES as readonly number[]).includes(rate), 'Choose 5, 12 or 18%'),
  batchEnabled: z.boolean().optional().default(false),
  sortNo: z.string().trim().max(60).optional().default(''),
  tallyCategory: z.string().trim().max(120).optional().default(''),
  benchmark: z.number().int().min(0).max(10_000_000),
  stockStatus: stockStatusSchema,
  active: z.boolean(),
  // The form no longer edits variants; a save that leaves them out keeps what the product already has.
  colors: unique(z.string().trim().min(1).max(40)).optional(),
  sizes: unique(z.string().trim().min(1).max(40)).optional(),
  gsm: unique(z.number().int().positive().max(5000)).optional(),
  description: z.string().trim().max(2000),
  imagePath: z.string().max(200).nullable(),
  imagePaths: z.array(z.string().max(200)).max(5),
});
export type ProductInput = z.infer<typeof productInputSchema>;

// What the product form offers from Tally: the stock categories the connector last read for the company.
export const productTallyListsSchema = z.object({ stockCategories: z.array(z.string()), fetchedAt: nullableDateTime() });
export type ProductTallyLists = z.infer<typeof productTallyListsSchema>;

export const imageUploadInputSchema = z.object({
  contentType: z.enum(IMAGE_TYPES, 'Use a JPG, PNG or WebP image'),
  size: z.number().int().positive().max(IMAGE_MAX_BYTES, 'Images must be 5 MB or smaller'),
});
export type ImageUploadInput = z.infer<typeof imageUploadInputSchema>;

export const imageUploadSchema = z.object({ uploadUrl: z.string(), path: z.string(), url: z.string() });
export type ImageUpload = z.infer<typeof imageUploadSchema>;

// What the apps see of a product: no stock, benchmark or storage path.
export const catalogProductSchema = productSchema
  .omit({ stockStatus: true, benchmark: true, active: true, imagePath: true, imagePaths: true, sortNo: true, tallyCategory: true, tallyName: true, tallyPrices: true, tallyPriceLevel: true })
  .meta({ id: 'CatalogProduct' });
export type CatalogProduct = z.infer<typeof catalogProductSchema>;

export const catalogCategorySchema = z.object({ id: z.uuid(), name: z.string() }).meta({ id: 'CatalogCategory' });

export const catalogSchema = z.object({
  categories: z.array(catalogCategorySchema),
  products: z.array(catalogProductSchema),
  widths: z.array(z.string()),
});
export type Catalog = z.infer<typeof catalogSchema>;
