import { TALLY_ERROR_KINDS, TALLY_RUN_STATUSES } from '@cz/domain';
import { z } from 'zod';
import { nullableDateTime, nullableId, nullableText, requiredText } from './common.js';
import { payMethodSchema, tallyLedgerRowSchema } from './invoices.js';

export const tallyRunStatusSchema = z.enum(TALLY_RUN_STATUSES).meta({ id: 'TallyRunStatus' });
export const tallyErrorKindSchema = z.enum(TALLY_ERROR_KINDS).meta({ id: 'TallyErrorKind' });

export const tallyRunSchema = z
  .object({
    id: z.uuid(),
    type: z.string(),
    trigger: z.enum(['auto', 'manual']),
    status: tallyRunStatusSchema,
    step: z.string(),
    pct: z.number().int(),
    records: z.number().int(),
    invoices: z.number().int(),
    error: z.string(),
    startedAt: z.iso.datetime(),
    finishedAt: nullableDateTime(),
  })
  .meta({ id: 'TallyRun' });
export type TallyRun = z.infer<typeof tallyRunSchema>;

export const tallyErrorSchema = z
  .object({
    id: z.uuid(),
    at: z.iso.datetime(),
    kind: tallyErrorKindSchema,
    ref: z.string(),
    message: z.string(),
    resolved: z.boolean(),
    resolution: z.string(),
    // The failed voucher's figures, which prefill "Enter manually".
    invoice: z
      .object({
        orderId: nullableId(),
        orderRef: z.string(),
        number: z.string(),
        date: z.iso.date(),
        subtotal: z.number(),
        discount: z.number(),
        taxable: z.number(),
        cgst: z.number(),
        sgst: z.number(),
        igst: z.number().default(0),
        total: z.number(),
        transport: z.string(),
        bookedTo: z.string(),
        lr: z.string(),
      })
      .nullable()
      .meta({ id: 'TallyErrorInvoice' }),
    receipt: z
      .object({
        invoiceId: nullableId(),
        invoiceNumber: z.string(),
        method: payMethodSchema,
        ref: z.string(),
        amount: z.number(),
      })
      .nullable()
      .meta({ id: 'TallyErrorReceipt' }),
  })
  .meta({ id: 'TallyError' });
export type TallyError = z.infer<typeof tallyErrorSchema>;

// The Tally screen for the company being worked in: connection settings, the connector's last check-in, the run in progress and both logs.
export const tallyViewSchema = z.object({
  url: z.string(),
  syncUser: z.string(),
  autoSync: z.boolean(),
  intervalMinutes: z.number().int(),
  keyHint: z.string(),
  keyIssuedAt: nullableDateTime(),
  seenAt: nullableDateTime(),
  online: z.boolean(),
  tallyReachable: z.boolean(),
  // The company's name in Tally and whether the connector found it loaded at its last check-in.
  company: z.string(),
  loaded: z.boolean(),
  salesLedgerConfigured: z.boolean(),
  // Platform changes waiting to be written into this company in Tally.
  pendingPush: z.number().int(),
  connectorVersion: z.string(),
  lastSyncAt: nullableDateTime(),
  queued: z.boolean(),
  running: tallyRunSchema.nullable(),
  runs: z.array(tallyRunSchema),
  errors: z.array(tallyErrorSchema),
});
export type TallyView = z.infer<typeof tallyViewSchema>;

export const tallySettingsInputSchema = z.object({
  url: requiredText('Enter the Tally server URL', 300).refine(
    (value) => /^https?:\/\/\S+$/i.test(value),
    'Enter a URL starting with http:// or https://',
  ),
  syncUser: requiredText('Enter the sync user', 80),
  autoSync: z.boolean(),
  intervalMinutes: z.number().int().min(5, 'At least every 5 minutes').max(1440, 'At most once a day'),
});
export type TallySettingsInput = z.infer<typeof tallySettingsInputSchema>;

// "Sync now" is queued for the connector; its state is followed until the run it starts has finished.
export const tallySyncSchema = z.object({ commandId: z.uuid() });
export type TallySync = z.infer<typeof tallySyncSchema>;
export const tallyCommandSchema = z.object({
  state: z.enum(['queued', 'running', 'done']),
  run: tallyRunSchema.nullable(),
});
export type TallyCommand = z.infer<typeof tallyCommandSchema>;

// Shown once when issued; the platform keeps only its hash.
export const tallyKeySchema = z.object({ key: z.string(), hint: z.string() });
export type TallyKey = z.infer<typeof tallyKeySchema>;

// Manually set or update an existing connector key.
export const updateTallyKeyInputSchema = z.object({
  key: requiredText('Enter the connector key', 120).refine(
    (k) => /^cztally_[A-Za-z0-9_-]{10,}$/.test(k.trim()) || k.trim().length >= 16,
    'Invalid key format. Connector key must start with cztally_ or have at least 16 characters',
  ),
});
export type UpdateTallyKeyInput = z.infer<typeof updateTallyKeyInputSchema>;

const amount = (label: string) =>
  z
    .number({ error: `Enter the ${label}` })
    .min(0, `The ${label} can't be negative`)
    .max(1_000_000_000);

// An invoice typed in from the Tally PDF while Tally is out of reach; the next sync merges it by number.
export const manualInvoiceInputSchema = z.object({
  orderId: z.uuid({ error: 'Choose the order' }),
  number: requiredText('Enter the Tally invoice number', 40),
  date: z.iso.date({ error: 'Enter the invoice date' }),
  subtotal: amount('subtotal'),
  discount: amount('discount'),
  taxable: amount('taxable value'),
  cgst: amount('CGST'),
  sgst: amount('SGST'),
  igst: amount('IGST').optional().default(0),
  total: amount('total').refine((value) => value > 0, 'Enter the invoice total'),
  transport: z.string().trim().max(120),
  bookedTo: z.string().trim().max(120),
  lr: z.string().trim().max(40),
  pdfPath: z.string().max(300).nullable().meta({ type: 'string', nullable: true }),
  errorId: nullableId(),
});
export type ManualInvoiceInput = z.infer<typeof manualInvoiceInputSchema>;

export const pdfUploadSchema = z.object({ uploadUrl: z.string(), path: z.string() });
export type PdfUpload = z.infer<typeof pdfUploadSchema>;

export const tallyResolveInputSchema = z.object({ resolution: requiredText('Say how it was resolved', 80) });
export type TallyResolveInput = z.infer<typeof tallyResolveInputSchema>;

export const confirmBrakeInputSchema = z.object({
  confirmation: z.literal('CONFIRM_CANCEL'),
  reason: z.string().trim().min(3, 'Provide a reason (at least 3 characters)').max(500),
  orderIds: z.array(z.uuid()).min(1, 'Provide at least one order ID to confirm'),
});
export type ConfirmBrakeInput = z.infer<typeof confirmBrakeInputSchema>;

// A company loaded in TallyPrime, as the connector reads it from Tally's company list.
export const tallyCompanyReportSchema = z
  .object({
    name: z.string().min(1).max(200),
    guid: z.string().max(120),
    formalName: z.string().max(200),
    mailingName: z.string().max(200),
    address: z.array(z.string().max(200)).max(10),
    state: z.string().max(80),
    pin: z.string().max(20),
    gstin: z.string().max(20),
    email: z.string().max(200).optional(),
    cin: z.string().max(60).optional(),
    udyam: z.string().max(120).optional(),
    bank: z
      .object({
        name: z.string().max(120),
        account: z.string().max(60),
        branchIfsc: z.string().max(160),
      })
      .optional(),
  })
  .meta({ id: 'TallyCompanyReport' });
export type TallyCompanyReport = z.infer<typeof tallyCompanyReportSchema>;

// What the connector reports on each check-in, and what it is told back.
export const connectorHeartbeatInputSchema = z.object({
  version: z.string().max(40),
  tallyReachable: z.boolean(),
  companies: z.array(tallyCompanyReportSchema).max(50),
});
export type ConnectorHeartbeatInput = z.infer<typeof connectorHeartbeatInputSchema>;

// A loaded company the platform has switched on, with how far it has been read and what waits for it.
export const connectorCompanySchema = z
  .object({
    id: z.uuid(),
    tallyName: z.string(),
    cursors: z.record(z.string(), z.number()),
    // The first voucher date worth reading (YYYY-MM-DD); anything older predates every platform order in this company.
    since: z.string(),
    // Platform changes waiting to be written into this company.
    pending: z.number().int(),
    // A "Sync now" the office asked for, if one is waiting.
    commandId: nullableId(),
    // When true, the connector uses V2 outbox sync (claim/result) for sales orders in this company.
    offlineSyncV2: z.boolean().optional(),
  })
  .meta({ id: 'ConnectorCompany' });
export type ConnectorCompany = z.infer<typeof connectorCompanySchema>;

export const connectorHeartbeatSchema = z.object({
  url: z.string(),
  autoSync: z.boolean(),
  intervalMinutes: z.number().int(),
  // The stock-item fields the platform wants read, by name: Tally builds and customisations keep the same field under
  // different names, so the platform names them here and a new name needs no change on the PC.
  itemFields: z.array(z.string()).optional(),
  // The labels Tally's item screen shows the Sort No., Dimension and Re-order Level under. A customised Tally keeps them as
  // fields of its own naming, so the connector finds them by the label instead, and a new wording needs no change on the PC.
  itemLabels: z
    .object({ sortNo: z.array(z.string()), width: z.array(z.string()), reorder: z.array(z.string()).optional() })
    .optional(),
  // The connector this platform runs with: one older than it fetches this build, checks it against the checksum, and restarts
  // on it, so a fix reaches every PC without anyone there.
  update: z.object({ version: z.string(), url: z.string(), sha256: z.string() }).nullable().optional(),
  companies: z.array(connectorCompanySchema),
});
export type ConnectorHeartbeat = z.infer<typeof connectorHeartbeatSchema>;

// A pull reads a company's books into the platform; a push writes the platform's changes into it.
export const connectorRunInputSchema = z.object({
  companyId: z.uuid(),
  direction: z.enum(['pull', 'push']),
  type: z.string().min(1).max(60),
  trigger: z.enum(['auto', 'manual']),
  commandId: nullableId(),
});
export type ConnectorRunInput = z.infer<typeof connectorRunInputSchema>;

export const connectorRunSchema = z.object({ id: z.uuid() });
export type ConnectorRun = z.infer<typeof connectorRunSchema>;

export const connectorProgressInputSchema = z.object({
  step: z.string().max(120),
  pct: z.number().int().min(0).max(100),
});
export type ConnectorProgressInput = z.infer<typeof connectorProgressInputSchema>;

export const connectorFinishInputSchema = z.object({
  status: z.enum(['Success', 'Partial', 'Failed']),
  error: z.string().max(500),
  cursors: z.record(z.string(), z.number().int()),
});
export type ConnectorFinishInput = z.infer<typeof connectorFinishInputSchema>;

const money = z.number().min(-1_000_000_000).max(1_000_000_000);

// One goods line of a Sales Order or invoice as Tally holds it.
export const tallySalesOrderLineSchema = z
  .object({
    item: z.string().max(200),
    qty: z.number(),
    unit: z.string().max(20),
    rate: z.number(),
    amount: money,
    bale: z.string().max(60).optional(),
    pieces: z.string().max(30).optional(),
    hsn: z.string().max(24).optional(),
    gstRate: z.number().optional(),
  })
  .meta({ id: 'TallySalesOrderLine' });
export type TallySalesOrderLine = z.infer<typeof tallySalesOrderLineSchema>;

// A sales or proforma voucher as the connector reads it; order and dispatch/e-Invoice details come verbatim from Tally.
export const tallyInvoiceVoucherSchema = z
  .object({
    guid: z.string().min(1).max(120),
    number: z.string().min(1).max(40),
    voucherType: z.string().max(60).optional(),
    isProforma: z.boolean().optional(),
    date: z.iso.date(),
    orderRef: z.string().max(60),
    orderDate: z.string().max(20).optional(),
    deliveryNote: z.string().max(120).optional(),
    deliveryNoteDate: z.string().max(20).optional(),
    dispatchDocNo: z.string().max(60).optional(),
    baleNo: z.string().max(120).optional(),
    eWayBillNo: z.string().max(60).optional(),
    agentName: z.string().max(120).optional(),
    paymentTerms: z.string().max(120).optional(),
    irn: z.string().max(120).optional(),
    ackNo: z.string().max(60).optional(),
    ackDate: z.string().max(20).optional(),
    qrCode: z.string().max(4000).optional(),
    roundOff: money.optional(),
    narration: z.string().max(1000).optional(),
    ledgerRows: z.array(tallyLedgerRowSchema).max(50).optional(),
    party: z.string().max(200),
    gstin: z.string().max(20),
    buyerName: z.string().max(200).optional(),
    buyerAddress: z.string().max(500).optional(),
    buyerState: z.string().max(80).optional(),
    subtotal: money,
    discount: money,
    taxable: money,
    cgst: money,
    sgst: money,
    igst: money,
    total: money,
    transport: z.string().max(120),
    bookedTo: z.string().max(120),
    lr: z.string().max(40),
    cancelled: z.boolean(),
    // The goods it bills, so an invoice or proforma raised in Tally keeps its real lines verbatim.
    lines: z.array(tallySalesOrderLineSchema).max(500).optional().default([]),
    diag: z.string().max(600).optional(),
  })
  .meta({ id: 'TallyInvoiceVoucher' });
export type TallyInvoiceVoucher = z.infer<typeof tallyInvoiceVoucherSchema>;

// A receipt voucher; its bill-wise lines name the invoices it settles.
export const tallyReceiptVoucherSchema = z
  .object({
    guid: z.string().min(1).max(120),
    number: z.string().min(1).max(40),
    date: z.iso.date(),
    party: z.string().max(200),
    amount: money.optional(),
    method: payMethodSchema,
    ref: z.string().max(80),
    narration: z.string().max(500).optional(),
    updatedAt: z.string().max(40).optional(),
    bills: z
      .array(z.object({ number: z.string().min(1).max(40), amount: money }).meta({ id: 'TallyBillShare' }))
      .max(200),
    cancelled: z.boolean(),
  })
  .meta({ id: 'TallyReceiptVoucher' });
export type TallyReceiptVoucher = z.infer<typeof tallyReceiptVoucherSchema>;

export const tallySalesOrderVoucherSchema = z
  .object({
    guid: z.string().min(1).max(120),
    number: z.string().min(1).max(40),
    masterId: z.number().int().optional(),
    alterId: z.number().int().optional(),
    date: z.iso.date(),
    // Any order number the voucher names, for matching; older connectors send only this.
    orderRef: z.string().max(60),
    // The Order No. on the voucher itself, which the office may renumber in Tally: only this field is taken back onto the order.
    orderNo: z.string().max(60).default(''),
    party: z.string().max(200),
    // The Dispatch Details, as Tally holds them after the office's own edits.
    transporter: z.string().max(200).default(''),
    deliveryPlace: z.string().max(500).default(''),
    agent: z.string().max(200).default(''),
    total: money,
    // What Tally's own rows say when the office raised the order there: a discount row and the tax split. Optional because a connector
    // already on the client's PC sends a Sales Order without them until it is replaced.
    cgst: money.optional().default(0),
    sgst: money.optional().default(0),
    igst: money.optional().default(0),
    discount: money.optional().default(0),
    narration: z.string().max(500).default(''),
    lines: z.array(tallySalesOrderLineSchema).default([]),
    cancelled: z.boolean().default(false),
    preClosed: z.boolean().optional().default(false),
    preCloseReason: z.string().max(240).optional().default(''),
  })
  .meta({ id: 'TallySalesOrderVoucher' });
export type TallySalesOrderVoucher = z.infer<typeof tallySalesOrderVoucherSchema>;

export const tallyDeliveryNotePieceSchema = z
  .object({
    slNo: z.number().int().optional(),
    metres: z.number(),
    pcs: z.number().int().optional().default(1),
  })
  .meta({ id: 'TallyDeliveryNotePiece' });
export type TallyDeliveryNotePiece = z.infer<typeof tallyDeliveryNotePieceSchema>;

export const tallyDeliveryNoteLineSchema = z
  .object({
    item: z.string().max(200),
    qty: z.number(),
    unit: z.string().max(20),
    rate: z.number(),
    amount: money,
    pcs: z.number().int().optional().default(0),
    pieces: z.array(tallyDeliveryNotePieceSchema).max(500).optional().default([]),
  })
  .meta({ id: 'TallyDeliveryNoteLine' });
export type TallyDeliveryNoteLine = z.infer<typeof tallyDeliveryNoteLineSchema>;

export const tallyDeliveryNoteVoucherSchema = z
  .object({
    guid: z.string().min(1).max(120),
    number: z.string().min(1).max(40),
    masterId: z.number().int().optional(),
    alterId: z.number().int().optional(),
    date: z.iso.date(),
    orderRef: z.string().max(60),
    party: z.string().max(200),
    gstin: z.string().max(20).optional().default(''),
    baleNo: z.string().max(60).optional().default(''),
    packingType: z.string().max(80).optional().default(''),
    nettWt: z.number().nullable().optional(),
    grossWt: z.number().nullable().optional(),
    narration: z.string().max(500).optional().default(''),
    lines: z.array(tallyDeliveryNoteLineSchema).max(500).optional().default([]),
    cancelled: z.boolean().optional().default(false),
    diag: z.string().max(600).optional(),
  })
  .meta({ id: 'TallyDeliveryNoteVoucher' });
export type TallyDeliveryNoteVoucher = z.infer<typeof tallyDeliveryNoteVoucherSchema>;

// A stock item and every name it is known by in Tally (name, aliases, part number), plus its GUID. The platform matches a
// product by the GUID it was linked to and falls back to the short number; names alone miss an item renamed in Tally.
export const tallyStockItemSchema = z
  .object({
    names: z.array(z.string().max(200)).min(1).max(20),
    closing: z.number(),
    // Optional because a connector already on the client's PC sends closing balances without it until it is replaced.
    guid: z.string().max(120).optional().default(''),
  })
  .meta({ id: 'TallyStockItem' });
export type TallyStockItem = z.infer<typeof tallyStockItemSchema>;

// Master records carry Tally's identity: the GUID never changes, the AlterID grows with every edit.
const masterIdentity = {
  guid: z.string().min(1).max(120),
  masterId: z.number().int().min(0),
  alterId: z.number().int().min(0),
  name: z.string().min(1).max(200),
};

// A Sundry Debtors ledger: the party as the company books it.
export const tallyLedgerSchema = z
  .object({
    ...masterIdentity,
    // The ledger group Tally files this party under, which is where a company keeps its own classes of party.
    // Optional because a connector already on the client's PC sends ledgers without it until it is replaced.
    group: z.string().max(200).optional().default(''),
    mailingName: z.string().max(200),
    address: z.array(z.string().max(200)).max(10),
    state: z.string().max(80),
    pin: z.string().max(20),
    gstin: z.string().max(20),
    contact: z.string().max(120),
    mobile: z.string().max(60),
    email: z.string().max(200),
    // The two Dispatch Details the party keeps on its own ledger, beside the address in Mailing Details. The office sets them
    // once per party, so every order for it starts from them. Optional because a connector on an older PC sends neither, and
    // an absent value must leave what the platform already holds alone.
    deliveryPlace: z.string().max(500).optional(),
    transportName: z.string().max(200).optional(),
    // Every Mailing Details field Tally returned, by its own tag name, so a build that spells Delivery Place or Transport
    // Name differently can be read without replacing the connector on the client's PC.
    mailing: z.record(z.string(), z.string()).optional(),
  })
  .meta({ id: 'TallyLedger' });
export type TallyLedger = z.infer<typeof tallyLedgerSchema>;

export const tallyStockGroupSchema = z
  .object({ ...masterIdentity, parent: z.string().max(200), gstRate: z.number().min(0).max(100).default(0) })
  .meta({ id: 'TallyStockGroup' });
export type TallyStockGroup = z.infer<typeof tallyStockGroupSchema>;

// A stock category is Tally's own Category field on an item — a flat master, not the group the item sits under.
export const tallyStockCategorySchema = z.object({ ...masterIdentity }).meta({ id: 'TallyStockCategory' });
export type TallyStockCategory = z.infer<typeof tallyStockCategorySchema>;

// One rate Tally holds on a stock item. An empty level is the item's own selling price; a named one is a price level the
// books set up, and from/to are the quantity slab it applies to (0 means the level has no slab).
export const tallyPriceSchema = z
  .object({
    level: z.string().max(120).default(''),
    rate: z.number(),
    unit: z.string().max(40).default(''),
    from: z.number().optional().default(0),
    to: z.number().optional().default(0),
    date: z.string().max(10).optional().default(''),
  })
  .meta({ id: 'TallyPrice' });
export type TallyPrice = z.infer<typeof tallyPriceSchema>;

// A stock item master: every name it goes by, its group, unit and GST rate.
export const tallyStockMasterSchema = z
  .object({
    ...masterIdentity,
    aliases: z.array(z.string().max(200)).max(20),
    partNo: z.string().max(120),
    // Tally's Sort No. and Dimension where the books carry them; the platform shows them as Sort no. and Width.
    sortNo: z.string().max(120).optional().default(''),
    width: z.string().max(40).optional().default(''),
    // Tally's Re-order Level where the books carry it — the quantity its own screen warns a stockman at. The platform
    // shows it as the product's Stock benchmark, which is what its stock status is measured against.
    reorder: z.string().max(60).optional().default(''),
    // Every value Tally returned for the field names the platform asked for, by name, so what a Tally calls a field can
    // change without the connector on the PC being updated.
    fields: z.record(z.string(), z.string()).optional().default({}),
    // Every rate the item holds in the books — the platform writes back to the one it reads, and never to a level Tally doesn't have.
    prices: z.array(tallyPriceSchema).max(50).optional().default([]),
    group: z.string().max(200),
    category: z.string().max(200).optional().default(''),
    unit: z.string().max(40),
    gstRate: z.number().min(0).max(100),
    batchEnabled: z.boolean().optional().default(false),
    description: z.string().max(1000),
  })
  .meta({ id: 'TallyStockMaster' });
export type TallyStockMaster = z.infer<typeof tallyStockMasterSchema>;

export const connectorLedgersInputSchema = z.object({ runId: z.uuid(), ledgers: z.array(tallyLedgerSchema).max(2000) });
export type ConnectorLedgersInput = z.infer<typeof connectorLedgersInputSchema>;
export const connectorStockGroupsInputSchema = z.object({
  runId: z.uuid(),
  groups: z.array(tallyStockGroupSchema).max(2000),
});
export type ConnectorStockGroupsInput = z.infer<typeof connectorStockGroupsInputSchema>;
export const connectorStockCategoriesInputSchema = z.object({
  runId: z.uuid(),
  categories: z.array(tallyStockCategorySchema).max(2000),
});
export type ConnectorStockCategoriesInput = z.infer<typeof connectorStockCategoriesInputSchema>;
// The names of ledgers the connector read from Tally, for the office to pick from.
export const connectorListsInputSchema = z.object({
  runId: z.uuid(),
  salesLedgers: z.array(z.string().max(200)).max(2000),
  bankLedgers: z.array(z.string().max(200)).max(2000),
  agentGroups: z.array(z.string().max(200)).max(2000).optional(),
  // What Tally's stock item masters export carries, field by field with a sample value, so the platform can see where a
  // Tally keeps the Sort No. and Dimension and name them without anyone at the PC.
  itemFieldsSeen: z.object({ items: z.number().int(), entries: z.array(z.string().max(200)).max(200) }).optional(),
});
export type ConnectorListsInput = z.infer<typeof connectorListsInputSchema>;
// Every invoice or receipt Tally holds dated within one slice of the books, by GUID: what the platform has from that slice
// and Tally no longer does was deleted there.
export const connectorPresentInputSchema = z.object({
  runId: z.uuid(),
  kind: z.enum(['sales', 'receipt', 'sales_order', 'delivery_note']),
  from: z.iso.date(),
  to: z.iso.date(),
  guids: z.array(z.string().max(120)).max(20000),
});
export type ConnectorPresentInput = z.infer<typeof connectorPresentInputSchema>;
export const connectorDeliveryNotesInputSchema = z.object({
  runId: z.uuid(),
  vouchers: z.array(tallyDeliveryNoteVoucherSchema).max(500),
});
export type ConnectorDeliveryNotesInput = z.infer<typeof connectorDeliveryNotesInputSchema>;
export const connectorStockMastersInputSchema = z.object({
  runId: z.uuid(),
  items: z.array(tallyStockMasterSchema).max(5000),
});
export type ConnectorStockMastersInput = z.infer<typeof connectorStockMastersInputSchema>;

// Platform changes written into Tally: party ledgers, stock groups and categories, stock items, Sales Orders, Delivery Notes and Receipts.
export const tallyOutboxKindSchema = z
  .enum(['ledger', 'stock_group', 'stock_category', 'stock_item', 'sales_order', 'delivery_note', 'receipt'])
  .meta({ id: 'TallyOutboxKind' });

export const pushLedgerSchema = z
  .object({
    name: z.string(),
    parent: z.string(),
    mailingName: z.string(),
    address: z.array(z.string()),
    state: z.string(),
    pin: z.string(),
    gstin: z.string(),
    registrationType: z.enum(['Regular', 'Unregistered']),
    contact: z.string(),
    mobile: z.string(),
    email: z.string(),
    creditDays: z.number().int(),
  })
  .meta({ id: 'PushLedger' });
export type PushLedger = z.infer<typeof pushLedgerSchema>;

export const pushStockGroupSchema = z.object({ name: z.string(), parent: z.string() }).meta({ id: 'PushStockGroup' });
export type PushStockGroup = z.infer<typeof pushStockGroupSchema>;

// A stock category is a name and nothing else; it is filed on the item, not under a group.
export const pushStockCategorySchema = z.object({ name: z.string() }).meta({ id: 'PushStockCategory' });
export type PushStockCategory = z.infer<typeof pushStockCategorySchema>;

export const pushStockItemSchema = z
  .object({
    name: z.string(),
    alias: z.string(),
    // Tally's Part No. is the accountant's own; the platform no longer writes its Sort no. there. Blank leaves it as Tally holds it.
    partNo: z.string().optional().default(''),
    // The platform's Sort no. goes to Tally's Sort No. (Additional Details) and its Width to the Dimension just below it, on a Tally that has them.
    sortNo: z.string().optional().default(''),
    width: z.string().optional().default(''),
    // The product's Stock benchmark goes to Tally's Re-order Level. Blank (0) leaves what Tally holds untouched — the
    // platform only writes a benchmark these books can take, never clears one.
    reorder: z.string().optional().default(''),
    group: z.string(),
    // The Tally stock category the item is filed under; blank leaves it as Tally has it.
    category: z.string().optional().default(''),
    unit: z.string(),
    gstRate: z.number(),
    hsn: z.string(),
    // The product's rate, written into the price level named below. Blank (0) or an unseen level leaves the item's rates as Tally holds them.
    rate: z.number().optional().default(0),
    priceLevel: z.string().optional().default(''),
    batchEnabled: z.boolean().optional().default(false),
    description: z.string(),
  })
  .meta({ id: 'PushStockItem' });
export type PushStockItem = z.infer<typeof pushStockItemSchema>;

export const pushSalesOrderLineSchema = z
  .object({ item: z.string(), qty: z.number(), unit: z.string(), rate: z.number(), amount: z.number() })
  .meta({ id: 'PushSalesOrderLine' });

// A Sales Order carries the ORD number as its order reference, so the invoice raised from it finds its way back.
export const pushSalesOrderSchema = z
  .object({
    ref: z.string(),
    date: z.iso.date(),
    dueDate: z.string(),
    party: z.string(),
    narration: z.string(),
    // Tally's Dispatch Details: Transporter Name, Delivery Place and Line / Agent Name.
    transporter: z.string().optional().default(''),
    deliveryPlace: z.string().optional().default(''),
    agent: z.string().optional().default(''),
    lines: z.array(pushSalesOrderLineSchema),
    salesLedger: z.string(),
    discountLedger: z.string(),
    cgstLedger: z.string(),
    sgstLedger: z.string(),
    igstLedger: z.string().optional().default(''),
    discount: z.number(),
    cgst: z.number(),
    sgst: z.number(),
    igst: z.number().optional().default(0),
    total: z.number(),
    address: z.array(z.string()).optional().default([]),
    state: z.string().optional().default(''),
    pin: z.string().optional().default(''),
    gstin: z.string().optional().default(''),
  })
  .meta({ id: 'PushSalesOrder' });
export type PushSalesOrder = z.infer<typeof pushSalesOrderSchema>;

// A payment recorded in the app, written to Tally as a Receipt against the invoice it settles.
export const pushReceiptSchema = z
  .object({
    ref: z.string(),
    date: z.iso.date(),
    party: z.string(),
    ledger: z.string(),
    amount: z.number(),
    invoice: z.string(),
    narration: z.string(),
  })
  .meta({ id: 'PushReceipt' });
export type PushReceipt = z.infer<typeof pushReceiptSchema>;

export const pushDeliveryNoteLineSchema = z
  .object({
    item: z.string(),
    qty: z.number(),
    unit: z.string(),
    rate: z.number(),
    amount: z.number(),
    pcs: z.number().int(),
    pieces: z.array(tallyDeliveryNotePieceSchema).default([]),
  })
  .meta({ id: 'PushDeliveryNoteLine' });

export const pushDeliveryNoteSchema = z
  .object({
    ref: z.string(),
    serialNo: z.string(),
    date: z.iso.date(),
    orderRef: z.string(),
    dueDate: z.string(),
    party: z.string(),
    baleNo: z.string().optional().default(''),
    packingType: z.string().optional().default(''),
    nettWt: z.number().nullable().optional(),
    grossWt: z.number().nullable().optional(),
    narration: z.string().optional().default(''),
    transporter: z.string().optional().default(''),
    deliveryPlace: z.string().optional().default(''),
    salesLedger: z.string().optional().default(''),
    lines: z.array(pushDeliveryNoteLineSchema),
    address: z.array(z.string()).optional().default([]),
    state: z.string().optional().default(''),
    pin: z.string().optional().default(''),
    gstin: z.string().optional().default(''),
  })
  .meta({ id: 'PushDeliveryNote' });
export type PushDeliveryNote = z.infer<typeof pushDeliveryNoteSchema>;

// One queued change: the GUID and name Tally holds the master under, if it has it, and what to write.
export const tallyOutboxItemSchema = z
  .object({
    id: z.uuid(),
    kind: tallyOutboxKindSchema,
    action: z.enum(['upsert', 'delete', 'create', 'cancel']),
    ref: z.string(),
    guid: nullableText(),
    tallyName: nullableText(),
    ledger: pushLedgerSchema.nullable(),
    stockGroup: pushStockGroupSchema.nullable(),
    stockCategory: pushStockCategorySchema.nullable().optional().default(null),
    stockItem: pushStockItemSchema.nullable(),
    salesOrder: pushSalesOrderSchema.nullable(),
    deliveryNote: pushDeliveryNoteSchema.nullable().optional().default(null),
    receipt: pushReceiptSchema.nullable().optional().default(null),
  })
  .meta({ id: 'TallyOutboxItem' });
export type TallyOutboxItem = z.infer<typeof tallyOutboxItemSchema>;

export const connectorPickInputSchema = z.object({ runId: z.uuid(), limit: z.number().int().min(1).max(200) });
export type ConnectorPickInput = z.infer<typeof connectorPickInputSchema>;
export const connectorPickSchema = z.object({ items: z.array(tallyOutboxItemSchema) });
export type ConnectorPick = z.infer<typeof connectorPickSchema>;

// What happened to one change: written (with Tally's identity read back), linked to a master Tally already had, or refused.
export const tallyOutboxResultSchema = z
  .object({
    id: z.uuid(),
    outcome: z.enum(['done', 'linked', 'failed']),
    guid: z.string().max(120),
    masterId: z.number().int().min(0),
    alterId: z.number().int().min(0),
    name: z.string().max(200),
    // A Sales Order's number as Tally gave it.
    number: z.string().max(60),
    message: z.string().max(500),
    // For "linked": the master as Tally holds it, which the platform takes in place of its own change.
    ledger: tallyLedgerSchema.nullable(),
    stockGroup: tallyStockGroupSchema.nullable(),
    stockItem: tallyStockMasterSchema.nullable(),
  })
  .meta({ id: 'TallyOutboxResult' });
export type TallyOutboxResult = z.infer<typeof tallyOutboxResultSchema>;

export const connectorAckInputSchema = z.object({
  runId: z.uuid(),
  results: z.array(tallyOutboxResultSchema).max(200),
});
export type ConnectorAckInput = z.infer<typeof connectorAckInputSchema>;

export const connectorInvoicesInputSchema = z.object({
  runId: z.uuid(),
  vouchers: z.array(tallyInvoiceVoucherSchema).max(500),
});
export type ConnectorInvoicesInput = z.infer<typeof connectorInvoicesInputSchema>;
export const connectorReceiptsInputSchema = z.object({
  runId: z.uuid(),
  vouchers: z.array(tallyReceiptVoucherSchema).max(500),
});
export type ConnectorReceiptsInput = z.infer<typeof connectorReceiptsInputSchema>;
export const connectorSalesOrdersInputSchema = z.object({
  runId: z.uuid(),
  vouchers: z.array(tallySalesOrderVoucherSchema).max(500),
});
export type ConnectorSalesOrdersInput = z.infer<typeof connectorSalesOrdersInputSchema>;
export const connectorStockInputSchema = z.object({ runId: z.uuid(), items: z.array(tallyStockItemSchema).max(5000) });
export type ConnectorStockInput = z.infer<typeof connectorStockInputSchema>;
export const connectorErrorInputSchema = z.object({
  runId: nullableId(),
  ref: z.string().min(1).max(80),
  message: z.string().min(1).max(500),
});
export type ConnectorErrorInput = z.infer<typeof connectorErrorInputSchema>;

export const connectorBatchSchema = z.object({ accepted: z.number().int(), failed: z.number().int() });
export type ConnectorBatch = z.infer<typeof connectorBatchSchema>;
