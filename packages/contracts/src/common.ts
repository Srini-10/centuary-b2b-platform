import { DELIVERY_MODES, LINE_STATUSES, ORDER_STATUSES, PAY_MODES, PAY_STATUSES, RECORD_STATUSES } from '@cz/domain';
import { z } from 'zod';

export const ERROR_CODES = [
  'validation_failed',
  'invalid_credentials',
  'account_inactive',
  'password_change_required',
  'unauthorized',
  'forbidden',
  'not_found',
  'conflict',
  'version_conflict',
  'rate_limited',
  'internal_error',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const fieldErrorSchema = z.object({ path: z.string(), message: z.string() }).meta({ id: 'FieldError' });

export const problemSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  code: z.enum(ERROR_CODES).meta({ id: 'ErrorCode' }),
  detail: z.string().optional(),
  instance: z.string().optional(),
  requestId: z.string().optional(),
  errors: z.array(fieldErrorSchema).optional(),
});
export type Problem = z.infer<typeof problemSchema>;

// Lists are filtered and paged on the server; a page holds every row the prototype showed at once.
export const pageQuerySchema = z.object({
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});

// Response roots carry no schema id (nestjs-zod names them after the DTO); ids mark the nested schemas clients share.
export const pageOf = <T extends z.ZodType>(item: T) => z.object({ items: z.array(item), total: z.number().int() });

// Multi-select filters travel as comma-separated ids.
export const idListSchema = z.string().regex(/^[0-9a-f-]{36}(,[0-9a-f-]{36})*$/i, 'Invalid id list');

export const recordStatusSchema = z.enum(RECORD_STATUSES).meta({ id: 'RecordStatus' });
export const orderStatusSchema = z.enum(ORDER_STATUSES).meta({ id: 'OrderStatus' });
export const payStatusSchema = z.enum(PAY_STATUSES).meta({ id: 'PayStatus' });
export const payModeSchema = z.enum(PAY_MODES).meta({ id: 'PayMode' });
export const deliveryModeSchema = z.enum(DELIVERY_MODES).meta({ id: 'DeliveryMode' });
export const lineStatusSchema = z.enum(LINE_STATUSES).meta({ id: 'LineStatus' });

export const requiredText = (message: string, max = 200) => z.string().trim().min(1, message).max(max);

// Zod writes a nullable string as type ["string", "null"], which OpenAPI 3.0 and @nestjs/swagger misread; the explicit type yields anyOf.
export const nullableText = () => z.string().nullable().meta({ type: 'string', nullable: true });
export const nullableNumber = () => z.number().nullable().meta({ type: 'number', nullable: true });
const isCalendarDate = (value: string) => {
  const at = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(at) && new Date(at).toISOString().startsWith(value);
};
// Calendar dates the app sends back stay plain YYYY-MM-DD text, never a moment in some device's timezone.
export const nullableDateText = () =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date')
    .refine(isCalendarDate, 'Enter a valid date')
    .nullable()
    .meta({ type: 'string', nullable: true });
export const nullableId = () => z.uuid().nullable().meta({ type: 'string', format: 'uuid', nullable: true });
export const nullableDate = () => z.iso.date().nullable().meta({ type: 'string', format: 'date', nullable: true });
export const nullableDateTime = () => z.iso.datetime().nullable().meta({ type: 'string', format: 'date-time', nullable: true });
export const optionalEmail = z
  .string()
  .trim()
  .max(200)
  .refine((value) => !value || z.email().safeParse(value).success, 'Enter a valid email');

export const sellerSchema = z
  .object({
    name: z.string(),
    office: z.string(),
    addr: z.string(),
    gstin: z.string(),
    phone: z.string(),
    mobile: z.string(),
    offMobile: z.string(),
    email: z.string(),
    jurisdiction: z.string(),
    cin: z.string().optional(),
    udyam: z.string().optional(),
    bank: z.object({ name: z.string(), account: z.string(), branchIfsc: z.string() }).optional(),
  })
  .meta({ id: 'Seller' });
export type SellerView = z.infer<typeof sellerSchema>;

export const activeInputSchema = z.object({ active: z.boolean() });
export type ActiveInput = z.infer<typeof activeInputSchema>;

export const credentialsSchema = z.object({ loginId: z.string(), password: z.string() });
export type Credentials = z.infer<typeof credentialsSchema>;

export const trendPointSchema = z.object({ month: z.string(), value: z.number() }).meta({ id: 'TrendPoint' });
export type TrendPoint = z.infer<typeof trendPointSchema>;

export const healthSchema = z.object({
  status: z.literal('ok'),
  db: z.enum(['ok', 'down']),
  time: z.iso.datetime(),
});
export type Health = z.infer<typeof healthSchema>;
