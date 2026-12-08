import { createHash } from 'node:crypto';
import { lineTotals, sharedCut } from '@cz/domain';
import { hash } from '@node-rs/argon2';
import { count, eq, sql } from 'drizzle-orm';
import { loadEnv } from '../config/env.js';
import { assertLocalDatabase } from '../config/local-db-guard.mjs';
import { createDb, createPool } from './client.js';
import {
  agentCompanies,
  agents,
  auditLog,
  categories,
  companies,
  customerCompanies,
  customers,
  DEFAULT_COMPANY_ID,
  invoices,
  loginEvents,
  orderEvents,
  orderItems,
  orders,
  packingSlips,
  payments,
  pricelistRequests,
  products,
  proformaOffers,
  salespersons,
  sampleRequests,
  settings,
  staffProfiles,
  tallyErrors,
  tallyRuns,
  tallySettings,
  users,
} from './schema/index.js';

// Dev/staging only: loads the prototype's own demo data so every screen can be compared with it 1:1.
const env = loadEnv();
if (env.NODE_ENV === 'production') throw new Error('The demo seed never runs in production.');

assertLocalDatabase(env.DATABASE_URL);

(globalThis as any).window = globalThis;
const tokenScript = new URL('../../../../design/prototype/tokens-and-data.js', import.meta.url).href;
await import(tokenScript);
const Z = (globalThis as any).CENTUARY;
const proto = Z.makeDb();

// Stable UUIDs per prototype id keep links and bookmarks valid across reseeds.
const idFor = (key: string) => {
  const h = createHash('sha256').update(`centuary:${key}`).digest('hex');
  const variant = ((Number.parseInt(h[16]!, 16) & 3) | 8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${variant}${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const numberOf = (loginId: string) => Number(loginId.replace(/\D/g, ''));

const pool = createPool(env.DATABASE_URL);
const db = createDb(pool);
const [existing] = await db.select({ n: count() }).from(users);
if (existing!.n > 0) {
  await pool.end();
  throw new Error('The database already has users — run `supabase db reset` before seeding.');
}

const [staffHash, agentHash, customerHash] = await Promise.all([hash(Z.CREDS.admin.pass), hash(Z.CREDS.agent.pass), hash(Z.CREDS.customer.pass)]);
const userIdByLogin = new Map<string, string>();

async function seedStaffAndSales(tx: any) {
  const staffUsers = [];
  const profiles = [];
  for (const role of Object.values<any>(Z.ROLES)) {
    const id = idFor(`staff:${role.key}`);
    staffUsers.push({ id, kind: 'staff' as const, loginId: role.user, email: role.user, passwordHash: staffHash, mustChangePassword: false });
    profiles.push({ userId: id, name: role.name, role: role.key });
  }
  await tx.insert(users).values(staffUsers);
  await tx.insert(staffProfiles).values(profiles);
  await tx.insert(salespersons).values(Z.SALESPERSONS.map((name: string) => ({ name })));
}

async function seedAgents(tx: any) {
  const agentUsers = [];
  const agentList = [];
  for (const a of proto.agents) {
    const userId = idFor(`user:${a.id}`);
    userIdByLogin.set(a.loginId, userId);
    agentUsers.push({ id: userId, kind: 'agent' as const, loginId: a.loginId, passwordHash: agentHash, mustChangePassword: false, status: a.status });
    agentList.push({
      id: idFor(a.id),
      userId,
      name: a.name,
      agency: a.agency,
      gstPan: a.gstPan,
      mobile: a.mobile,
      territory: a.territory,
      address: a.address,
      commissionPct: a.commissionPct,
      joinedOn: a.joined.slice(0, 10),
    });
  }
  await tx.insert(users).values(agentUsers);
  await tx.insert(agents).values(agentList);
  await tx.insert(agentCompanies).values(proto.agents.map((a: any) => ({ agentId: idFor(a.id), companyId: DEFAULT_COMPANY_ID })));
}

async function seedCustomers(tx: any, allCustomers: any[]) {
  const customerUsers = [];
  const custList = [];
  const custCompList = [];
  for (const c of allCustomers) {
    const userId = idFor(`user:${c.id}`);
    const email = c.email && c.email !== '—' ? c.email : null;
    userIdByLogin.set(c.loginId, userId);
    customerUsers.push({ id: userId, kind: 'customer' as const, loginId: c.loginId, email, passwordHash: customerHash, mustChangePassword: false, status: c.status });
    custList.push({
      id: idFor(c.id),
      userId,
      business: c.business,
      contact: c.contact,
      mobile: c.mobile,
      email,
      gstNo: c.gstNo || null,
      city: c.city,
      address: c.address,
      createdAt: new Date(c.created),
    });
    custCompList.push({ customerId: idFor(c.id), companyId: DEFAULT_COMPANY_ID, agentId: c.agentId ? idFor(c.agentId) : null, tallyLedgerName: c.business });
  }
  await tx.insert(users).values(customerUsers);
  await tx.insert(customers).values(custList);
  await tx.insert(customerCompanies).values(custCompList);
}

async function seedCatalog(tx: any, seededAt: number) {
  await tx.insert(categories).values(proto.categories.map((c: any, i: number) => ({ id: idFor(c.id), companyId: DEFAULT_COMPANY_ID, name: c.name, description: c.desc, sort: i })));
  await tx.insert(products).values(
    proto.products.map((p: any, i: number) => ({
      id: idFor(p.id),
      companyId: DEFAULT_COMPANY_ID,
      createdAt: new Date(seededAt - i * 1000),
      shortNo: p.shortNo,
      name: p.name,
      categoryId: idFor(p.cat),
      wth: p.wth,
      unit: p.units,
      price: p.price,
      gstRate: p.gst,
      batch: p.batch,
      benchmark: p.benchmark,
      stockStatus: p.stockStatus,
      active: p.active,
      colors: p.variants.colors,
      sizes: p.variants.sizes,
      gsm: p.variants.gsm,
      description: p.desc,
    })),
  );
  await tx.insert(proformaOffers).values(
    proto.proformaOffers.map((o: any) => ({ id: idFor(o.id), companyId: DEFAULT_COMPANY_ID, label: o.label, minAmount: o.minAmount, pct: o.pct, active: o.active, note: o.note })),
  );
}

async function seedOrders(tx: any) {
  const gstOf = new Map<string, number>(proto.products.map((p: any) => [p.id, p.gst]));
  const ordersList = [];
  const orderItemsList = [];
  const orderEventsList = [];

  for (const o of proto.orders) {
    const lines = o.items.map((it: any) => ({ ...it, gstRate: gstOf.get(it.p)! }));
    const proformaPct = o.payMode === 'Proforma' && o.proforma ? o.proforma.pct : 0;
    const { gst: _, proformaPct: __, ...totals } = lineTotals(lines, proformaPct);
    const id = idFor(o.id);
    ordersList.push({
      id,
      number: numberOf(o.orderNo),
      companyId: DEFAULT_COMPANY_ID,
      customerId: idFor(o.customerId),
      agentId: o.agentId ? idFor(o.agentId) : null,
      status: o.status,
      placedAt: new Date(o.placedAt),
      placedBy: o.placedBy,
      payMode: o.payMode,
      proformaOfferId: o.proforma ? idFor(o.proforma.offerId) : null,
      proformaLabel: o.proforma?.label ?? null,
      proformaPct,
      partial: o.partial,
      rejectReason: o.rejectReason,
      holdReason: o.holdReason,
      deliveryMode: o.delivery.mode,
      deliveryDate: o.delivery.date || null,
      expectedDelivery: o.expectedDelivery || null,
      transport: o.transport,
      remarks: o.remarks,
      cutLength: o.cutLength ?? sharedCut(o.items),
      tags: o.tags,
      lr: o.lr,
      advanceMethod: o.proformaPaid?.method ?? null,
      advanceRef: o.proformaPaid?.ref ?? '',
      advanceAmount: o.proformaPaid?.amount ?? null,
      advanceAt: o.proformaPaid ? new Date(o.proformaPaid.at) : null,
      advanceNotes: o.proformaPaid?.notes ?? '',
      ...totals,
      createdAt: new Date(o.placedAt),
    });
    for (let position = 0; position < lines.length; position++) {
      const it = lines[position]!;
      orderItemsList.push({
        orderId: id,
        position,
        productId: idFor(it.p),
        color: it.v.color,
        size: it.v.size,
        gsm: it.v.gsm,
        qty: it.qty,
        price: it.price,
        gstRate: it.gstRate,
        lineStatus: it.lineStatus,
        rejectReason: it.rejectReason,
      });
    }
    for (const e of o.timeline) {
      orderEventsList.push({ orderId: id, at: new Date(e.at), state: e.state, note: e.note });
    }
  }

  await tx.insert(orders).values(ordersList);
  await tx.insert(orderItems).values(orderItemsList);
  await tx.insert(orderEvents).values(orderEventsList);
}

async function seedPackingSlips(tx: any) {
  const slips = proto.packingSlips.map((slip: any) => ({
    id: idFor(slip.id),
    number: Number(slip.serialNo),
    orderId: idFor(slip.orderId),
    serialNo: slip.serialNo,
    date: slip.date,
    shift: slip.shift,
    category: slip.category,
    baleType: slip.baleType,
    packingType: slip.packingType,
    frGroup: slip.frGroup,
    collectorNo: slip.collectorNo,
    exciseNo: slip.exciseNo ?? '',
    contractNo: slip.contractNo,
    sampleLength: slip.sampleLength,
    flags: slip.flags,
    fentsRags: slip.fentsRags,
    description: slip.description,
    nettWt: slip.nettWt ? Number(slip.nettWt) : null,
    grossWt: slip.grossWt ? Number(slip.grossWt) : null,
    qualities: slip.qualities.map((q: any) => ({
      sortNos: q.sortNos,
      quality: q.quality,
      rate: q.rate ?? null,
      pieces: q.pieces.map((pc: any) => ({ sortNo: pc.s, metres: pc.m })),
    })),
    status: slip.status,
    completedAt: slip.status === 'Completed' ? new Date(`${slip.date}T18:00:00+05:30`) : null,
  }));
  await tx.insert(packingSlips).values(slips);
}

async function seedInvoices(tx: any, allCustomers: any[]) {
  const orderById = new Map<string, any>(proto.orders.map((o: any) => [o.id, o]));
  const customerById = new Map<string, any>(allCustomers.map((c: any) => [c.id, c]));
  const invoiceList = [];
  const paymentList = [];

  for (const inv of proto.invoices) {
    const order = orderById.get(inv.orderId);
    const id = idFor(inv.id);
    invoiceList.push({
      id,
      source: 'tally' as const,
      companyId: DEFAULT_COMPANY_ID,
      number: inv.id,
      orderId: idFor(inv.orderId),
      customerId: idFor(inv.customerId),
      date: new Date(inv.date),
      subtotal: inv.subtotal,
      discountPct: inv.discountPct,
      discount: inv.discount,
      proformaPct: inv.proformaPct ?? 0,
      proformaDiscount: inv.proformaDiscount ?? 0,
      taxable: inv.taxable,
      cgst: inv.cgst,
      sgst: inv.sgst,
      igst: inv.igst ?? 0,
      total: inv.total,
      paid: inv.paid,
      payStatus: inv.payStatus,
      payMode: order.payMode,
      transport: order.transport,
      bookedTo: customerById.get(inv.customerId).city,
      lr: order.lr,
      verifiedAt: ['Verified', 'Closed'].includes(inv.payStatus) ? new Date(inv.payments.at(-1).date) : null,
    });
    if (inv.payments.length) {
      for (const p of inv.payments) {
        paymentList.push({ invoiceId: id, method: p.method, ref: p.ref, amount: p.amount, receivedAt: new Date(p.date), notes: p.notes });
      }
    }
  }

  await tx.insert(invoices).values(invoiceList);
  if (paymentList.length) await tx.insert(payments).values(paymentList);
}

async function seedInterstate(tx: any) {
  const ord1074Id = idFor('ORD-1074');
  const ord1074PlacedAt = new Date('2026-08-20T11:00:00+05:30');
  const ord1074Items = [
    { p: 'P1', v: { color: 'White', size: '58"', gsm: 105 }, qty: 800, price: 118, gstRate: 5, lineStatus: 'approved' as const },
    { p: 'P2', v: { color: 'Ivory', size: '44"', gsm: 96 }, qty: 600, price: 142, gstRate: 5, lineStatus: 'approved' as const },
  ];
  const ord1074Totals = lineTotals(ord1074Items, 0, true);
  await tx.insert(orders).values({
    id: ord1074Id,
    number: 1074,
    companyId: DEFAULT_COMPANY_ID,
    customerId: idFor('C15'),
    agentId: idFor('A1'),
    status: 'Invoice Generated',
    placedAt: ord1074PlacedAt,
    placedBy: 'Customer',
    payMode: 'Normal',
    proformaOfferId: null,
    proformaLabel: null,
    proformaPct: 0,
    partial: false,
    rejectReason: '',
    holdReason: '',
    deliveryMode: 'Ready Delivery',
    deliveryDate: null,
    expectedDelivery: null,
    transport: 'VRL Logistics',
    deliveryPlace: 'Yeshwanthpur, Bengaluru, Karnataka',
    remarks: 'Inter-state delivery to Bengaluru',
    cutLength: null,
    tags: ['Inter-state'],
    lr: 'KA-LR-882109',
    advanceMethod: null,
    advanceRef: '',
    advanceAmount: null,
    advanceAt: null,
    advanceNotes: '',
    subtotal: ord1074Totals.subtotal,
    discountPct: ord1074Totals.discountPct,
    discount: ord1074Totals.discount,
    proformaDiscount: 0,
    taxable: ord1074Totals.taxable,
    cgst: 0,
    sgst: 0,
    igst: ord1074Totals.igst ?? ord1074Totals.gst,
    total: ord1074Totals.total,
    createdAt: ord1074PlacedAt,
  });
  await tx.insert(orderItems).values(
    ord1074Items.map((it, position) => ({
      orderId: ord1074Id,
      position,
      productId: idFor(it.p),
      color: it.v.color,
      size: it.v.size,
      gsm: it.v.gsm,
      qty: it.qty,
      price: it.price,
      gstRate: it.gstRate,
      lineStatus: it.lineStatus,
      rejectReason: '',
    })),
  );
  await tx.insert(orderEvents).values([
    { orderId: ord1074Id, at: ord1074PlacedAt, state: 'Pending Approval', note: 'Placed by customer' },
    { orderId: ord1074Id, at: new Date(ord1074PlacedAt.getTime() + 3600000), state: 'Approved', note: 'Approved' },
    { orderId: ord1074Id, at: new Date(ord1074PlacedAt.getTime() + 7200000), state: 'Packed', note: 'Packing completed' },
    { orderId: ord1074Id, at: new Date(ord1074PlacedAt.getTime() + 10800000), state: 'Invoice Generated', note: 'Invoice INV-8874 generated' },
  ]);

  const ps674Id = idFor('PS-674');
  await tx.insert(packingSlips).values({
    id: ps674Id,
    number: 674,
    orderId: ord1074Id,
    serialNo: '674',
    date: '2026-08-21',
    shift: 'Shift A',
    category: 'Commercial',
    baleType: 'Full Bale',
    packingType: 'Bale',
    frGroup: '',
    collectorNo: 'COL-4421',
    exciseNo: '',
    contractNo: 'ORD-1074',
    sampleLength: '1.0',
    flags: '',
    fentsRags: '',
    description: 'Cotton poplin & cambric for Bengaluru',
    nettWt: 240,
    grossWt: 255,
    qualities: [
      {
        sortNos: ['4401'],
        quality: 'Cotton Poplin 40s · White',
        rate: 118,
        pieces: [
          { sortNo: '4401', metres: 400 },
          { sortNo: '4401', metres: 400 },
        ],
      },
      {
        sortNos: ['4402'],
        quality: 'Cambric 60s · Ivory',
        rate: 142,
        pieces: [
          { sortNo: '4402', metres: 300 },
          { sortNo: '4402', metres: 300 },
        ],
      },
    ],
    status: 'Completed',
    completedAt: new Date('2026-08-21T18:00:00+05:30'),
  });

  const inv8874Id = idFor('INV-8874');
  await tx.insert(invoices).values({
    id: inv8874Id,
    source: 'tally',
    companyId: DEFAULT_COMPANY_ID,
    number: 'INV-8874',
    orderId: ord1074Id,
    customerId: idFor('C15'),
    slipId: ps674Id,
    date: new Date('2026-08-22T10:00:00+05:30'),
    subtotal: ord1074Totals.subtotal,
    discountPct: ord1074Totals.discountPct,
    discount: ord1074Totals.discount,
    proformaPct: 0,
    proformaDiscount: 0,
    taxable: ord1074Totals.taxable,
    cgst: 0,
    sgst: 0,
    igst: ord1074Totals.igst ?? ord1074Totals.gst,
    total: ord1074Totals.total,
    paid: 0,
    payStatus: 'Pending Payment',
    payMode: 'Normal',
    transport: 'VRL Logistics',
    bookedTo: 'Bengaluru',
    lr: 'KA-LR-882109',
  });
}

async function seedRequests(tx: any) {
  const requester = (r: any) => ({
    number: Number(r.id.replace(/\D/g, '')),
    companyId: DEFAULT_COMPANY_ID,
    customerId: r.customerId ? idFor(r.customerId) : null,
    agentId: r.agentId ? idFor(r.agentId) : null,
    forSelf: r.forSelf,
    notes: r.notes,
    raisedBy: r.raisedBy,
    createdAt: new Date(r.at),
    updatedAt: new Date(r.at),
  });
  await tx.insert(sampleRequests).values(
    proto.samples.map((r: any) => ({
      ...requester(r),
      id: idFor(r.id),
      productIds: (r.productIds?.length ? r.productIds : [r.productId]).map(idFor),
      colour: r.colour ?? '',
      status: r.status,
      dispatchedAt: r.status === 'Dispatched' || r.status === 'Closed' ? new Date(r.at) : null,
    })),
  );
  const rateCard = (categoryIds: string[]) => ({
    categories: proto.categories
      .filter((c: any) => !categoryIds.length || categoryIds.includes(c.id))
      .map((c: any) => ({
        name: c.name,
        products: proto.products
          .filter((p: any) => p.active && p.cat === c.id)
          .map((p: any) => ({ shortNo: p.shortNo, name: p.name, sizes: p.variants.sizes, colors: p.variants.colors, price: p.price, unit: p.units, gstRate: p.gst })),
      }))
      .filter((c: any) => c.products.length),
  });
  await tx.insert(pricelistRequests).values(
    proto.pricelists.map((r: any) => ({
      ...requester(r),
      id: idFor(r.id),
      categoryIds: r.categoryIds.map(idFor),
      status: r.status,
      sentAt: r.status === 'Sent' || r.status === 'Closed' ? new Date(r.at) : null,
      sentList: r.status === 'Sent' || r.status === 'Closed' ? rateCard(r.categoryIds) : null,
    })),
  );
  await tx.update(settings).set({ reminderDays: proto.settings.reminderDays, remindersOn: proto.settings.remindersOn }).where(eq(settings.companyId, DEFAULT_COMPANY_ID));
}

async function seedWeaving(tx: any, seededAt: number) {
  const [weaving] = await tx
    .insert(companies)
    .values({
      tallyName: 'Centuary Weaving Mills',
      tallySnapshot: { formalName: 'Centuary Weaving Mills LLP', mailingName: 'CENTUARY WEAVING MILLS LLP', address: ['SF No. 214, Perundurai Road', 'Erode'], state: 'Tamil Nadu', pin: '638052', gstin: '33AAKFC4417M1ZQ' },
      enabled: true,
      sort: 1,
      name: 'CENTUARY WEAVING MILLS LLP',
      office: 'Mill & Office',
      addr: 'SF No. 214, Perundurai Road, Erode – 638 052 (TN)',
      gstin: '33AAKFC4417M1ZQ',
      phone: '0424 - 2270611',
      mobile: '94433 63369',
      offMobile: '86678 88297',
      email: 'centuaryweaving@gmail.com',
      jurisdiction: 'Subject to Erode Jurisdiction',
    })
    .returning({ id: companies.id });
  const weavingId = weaving!.id;
  await tx.insert(settings).values({ companyId: weavingId, reminderDays: 45, remindersOn: true });
  await tx.insert(agentCompanies).values({ agentId: idFor('A1'), companyId: weavingId });
  await tx.insert(customerCompanies).values(
    ['C1', 'C2'].map((id) => ({ customerId: idFor(id), companyId: weavingId, agentId: idFor('A1'), tallyLedgerName: proto.customers.find((c: any) => c.id === id).business })),
  );
  const [greige, sheeting] = await tx
    .insert(categories)
    .values([
      { companyId: weavingId, name: 'Greige Fabrics', description: 'Loom-state cloth sold for processing', sort: 0 },
      { companyId: weavingId, name: 'Sheeting', description: 'Wide-width bed sheeting', sort: 1 },
    ])
    .returning({ id: categories.id });
  await tx.insert(products).values(
    [
      ['WV-GR-60', 'Greige Cambric 60s', greige!.id, 1.1, 64, '5208', ['Natural'], ['44"', '63"'], [80], 'Loom-state cambric for dyeing and printing.'],
      ['WV-GR-2020', 'Greige Sheeting 20s × 20s', greige!.id, 1.6, 72, '5209', ['Natural'], ['63"', '90"'], [140], 'Heavy greige sheeting in 20s count.'],
      ['WV-SH-90', 'Double Bed Sheeting 90"', sheeting!.id, 2.3, 168, '6302', ['White', 'Ivory'], ['90"', '108"'], [150, 170], 'Wide sheeting woven for double bed linen.'],
    ].map(([shortNo, name, categoryId, wth, price, batch, colors, sizes, gsm, description], i) => ({
      companyId: weavingId,
      createdAt: new Date(seededAt - (proto.products.length + i) * 1000),
      shortNo: shortNo as string,
      name: name as string,
      categoryId: categoryId as string,
      wth: wth as number,
      unit: 'Meters' as const,
      price: price as number,
      gstRate: 5,
      batch: batch as string,
      benchmark: 500,
      stockStatus: 'in' as const,
      active: true,
      colors: colors as string[],
      sizes: sizes as string[],
      gsm: gsm as number[],
      description: description as string,
    })),
  );
}

async function seedTallyLogs(tx: any) {
  await tx.update(tallySettings).set({ url: proto.tally.url, syncUser: proto.tally.user, autoSync: proto.tally.autoSync });
  await tx.update(companies).set({ lastSyncAt: new Date(proto.tally.lastSync), loadedAt: new Date(proto.tally.lastSync) }).where(eq(companies.id, DEFAULT_COMPANY_ID));
  await tx.insert(tallyRuns).values(
    proto.tallySyncLog.map((l: any) => ({
      id: idFor(l.id),
      companyId: DEFAULT_COMPANY_ID,
      type: l.type,
      trigger: 'auto' as const,
      status: l.status,
      pct: 100,
      records: l.records,
      invoices: l.type === 'Invoices' ? l.records : 0,
      startedAt: new Date(new Date(l.at).getTime() - Number.parseInt(l.dur, 10) * 1000),
      finishedAt: new Date(l.at),
    })),
  );
  await tx.insert(tallyErrors).values(
    proto.tallyErrorLog.map((e: any) => ({
      id: idFor(e.id),
      companyId: DEFAULT_COMPANY_ID,
      at: new Date(e.at),
      kind: 'invoice' as const,
      ref: e.ref,
      message: e.error,
      resolvedAt: e.resolved ? new Date(e.at) : null,
      resolution: e.resolved ? 'Resolved in Tally' : '',
    })),
  );
  await tx.insert(loginEvents).values(
    proto.loginLog.map((l: any) => ({
      at: new Date(l.at),
      userId: userIdByLogin.get(l.loginId) ?? null,
      loginId: l.loginId,
      userName: l.user,
      role: l.role,
      device: l.device,
      ip: l.ip,
      place: l.place,
      ok: l.ok,
      flag: l.flag ?? null,
    })),
  );
  const staffIdByName = new Map(Object.values<any>(Z.ROLES).map((role) => [role.name, idFor(`staff:${role.key}`)]));
  await tx.insert(auditLog).values(
    proto.auditLog.map((a: any) => ({
      at: new Date(a.at),
      companyId: DEFAULT_COMPANY_ID,
      actorId: staffIdByName.get(a.user) ?? null,
      actorName: a.user,
      actorRole: a.role,
      module: a.module,
      action: a.action,
      ref: a.ref,
      before: a.before,
      after: a.after,
    })),
  );
}

const interStateCustomer = {
  id: 'C15',
  business: 'Bengaluru Apparels & Textiles',
  contact: 'Rajesh Kumar',
  mobile: '+91 98450 12345',
  email: 'bengaluruapparels@gmail.com',
  gstNo: '29AABCB4321A1ZK',
  city: 'Bengaluru',
  address: '45 Industrial Suburb, Yeshwanthpur, Bengaluru – 560022, Karnataka',
  agentId: 'A1',
  status: 'active',
  loginId: 'CUST-2015',
  created: '2025-10-01',
};
// The prototype may carry the inter-state customer itself; it is seeded once either way.
const allCustomers = proto.customers.some((c: any) => c.id === interStateCustomer.id) ? proto.customers : [...proto.customers, interStateCustomer];
const seededAt = Date.now();

await db.transaction(async (tx) => {
  await seedStaffAndSales(tx);
  await seedAgents(tx);
  await seedCustomers(tx, allCustomers);
  await seedCatalog(tx, seededAt);
  await seedOrders(tx);
  await seedPackingSlips(tx);
  await seedInvoices(tx, allCustomers);
  await seedInterstate(tx);
  await seedRequests(tx);
  await seedWeaving(tx, seededAt);
  await seedTallyLogs(tx);

  await tx.execute(sql`select setval('app.agent_login_seq', ${Math.max(...proto.agents.map((a: any) => numberOf(a.loginId)))})`);
  await tx.execute(sql`select setval('app.customer_login_seq', ${Math.max(...proto.customers.map((c: any) => numberOf(c.loginId)))})`);
  await tx.execute(sql`select setval('app.order_seq', ${Math.max(...proto.orders.map((o: any) => numberOf(o.orderNo)))})`);
  await tx.execute(sql`select setval('app.slip_seq', ${Math.max(...proto.packingSlips.map((s: any) => Number(s.serialNo)))})`);
  await tx.execute(sql`select setval('app.sample_seq', ${Math.max(...proto.samples.map((r: any) => numberOf(r.id)))})`);
  await tx.execute(sql`select setval('app.pricelist_seq', ${Math.max(...proto.pricelists.map((r: any) => numberOf(r.id)))})`);
});

await pool.end();
console.log(
  `Seeded ${Object.keys(Z.ROLES).length} staff, ${Z.SALESPERSONS.length} salespersons, ${proto.agents.length} agents, ${proto.customers.length} customers, ${proto.categories.length} categories, ${proto.products.length} products, ${proto.orders.length} orders, ${proto.packingSlips.length} packing slips, ${proto.invoices.length} invoices, ${proto.samples.length} samples, ${proto.pricelists.length} pricelists.`,
);
