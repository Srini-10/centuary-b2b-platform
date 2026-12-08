export const ORDER_FLOW = ['Pending Approval', 'Approved', 'Packed', 'Invoice Generated', 'Dispatched', 'Closed'] as const;
export const PROFORMA_FLOW = [
  'Pending Approval',
  'Approved',
  'Packed',
  'Proforma Invoice',
  'Payment Confirmed',
  'Invoice Generated',
  'Dispatched',
  'Closed',
] as const;
export const ORDER_BRANCHES = ['Rejected', 'On Hold', 'Cancelled'] as const;
export const ORDER_STATUSES = [...PROFORMA_FLOW, ...ORDER_BRANCHES] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAY_STATUSES = ['Pending Payment', 'Partially Paid', 'Fully Paid', 'Verified', 'Closed'] as const;
export type PayStatus = (typeof PAY_STATUSES)[number];

export const PAY_METHODS = ['Bank Transfer', 'UPI', 'NEFT', 'RTGS', 'Cheque', 'Cash'] as const;
export type PayMethod = (typeof PAY_METHODS)[number];

export const PAY_MODES = ['Normal', 'Proforma'] as const;
export type PayMode = (typeof PAY_MODES)[number];

export const LINE_STATUSES = ['approved', 'rejected'] as const;
export type LineStatus = (typeof LINE_STATUSES)[number];

export const DELIVERY_MODES = ['Ready Delivery', 'Scheduled Delivery'] as const;
export type DeliveryMode = (typeof DELIVERY_MODES)[number];

export const UNITS = ['Meters', 'Kgs', 'Pieces', 'Pairs', 'Bundles'] as const;
export type Unit = (typeof UNITS)[number];

export const STOCK_STATUSES = ['in', 'low', 'out'] as const;
export type StockStatus = (typeof STOCK_STATUSES)[number];

export const GST_RATES = [5, 12, 18] as const;

export const SAMPLE_STATUSES = ['Requested', 'Approved', 'Dispatched', 'Closed', 'Rejected'] as const;
export type SampleStatus = (typeof SAMPLE_STATUSES)[number];

export const PRICELIST_STATUSES = ['Requested', 'Sent', 'Closed', 'Rejected'] as const;
export type PricelistStatus = (typeof PRICELIST_STATUSES)[number];

export const PACKING_TYPES = ['Bale', 'Roll', 'Than', 'Loose Pack', 'Carton'] as const;
export const BALE_TYPES = ['Full Bale', 'Half Bale', 'Mini Bale'] as const;
export const SHIFTS = ['Shift A', 'Shift B', 'Shift C'] as const;
export const SLIP_STATUSES = ['Draft', 'Completed', 'Cancelled'] as const;
export type SlipStatus = (typeof SLIP_STATUSES)[number];

export const ORDER_TAGS = ['Urgent order', 'Priority party', 'Hold dispatch', 'Follow up'] as const;

export const USER_KINDS = ['staff', 'agent', 'customer'] as const;
export type UserKind = (typeof USER_KINDS)[number];

export const RECORD_STATUSES = ['active', 'inactive'] as const;
export type RecordStatus = (typeof RECORD_STATUSES)[number];

export const INVOICE_SOURCES = ['tally', 'app', 'manual_pdf'] as const;
export type InvoiceSource = (typeof INVOICE_SOURCES)[number];

export const TALLY_RUN_STATUSES = ['Running', 'Success', 'Partial', 'Failed'] as const;
export type TallyRunStatus = (typeof TALLY_RUN_STATUSES)[number];
// What a sync error was about, so Retry and Enter manually know what to redo.
export const TALLY_ERROR_KINDS = ['invoice', 'receipt', 'stock', 'connector', 'ledger', 'stock_group', 'stock_category', 'stock_item', 'sales_order', 'delivery_note', 'conflict'] as const;
export type TallyErrorKind = (typeof TALLY_ERROR_KINDS)[number];

export const MAX_QUALITIES = 20;
export const PAGE_QUALITIES = 4;
export const DEFAULT_CUT_LENGTH = 30;
