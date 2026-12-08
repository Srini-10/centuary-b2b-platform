import { randomInt } from 'node:crypto';
import { COMPANY_HEADER } from '@cz/contracts';
import { INR, lineTotals, orderValue, slipTotals } from '@cz/domain';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { loadEnv } from '../src/config/env.js';
import { assertLocalDatabase } from '../src/config/local-db-guard.mjs';
import { DEFAULT_COMPANY_ID } from '../src/database/schema/index.js';

type Headers = Record<string, string>;
type Product = { id: string; price: number; gstRate: number; colors: string[]; sizes: string[]; gsm: number[] };

const env = loadEnv();

assertLocalDatabase(process.env.DATABASE_URL || process.env.DATABASE_ADMIN_URL);

const adminDb = new pg.Client({ connectionString: process.env.DATABASE_ADMIN_URL });
const webHeaders = { 'x-cz-client': 'admin', origin: env.ADMIN_ORIGIN };
// Office and agent requests name the company they work in; the seed's prototype data sits in the default one.
const company = { [COMPANY_HEADER]: DEFAULT_COMPANY_ID };
const catalogue: Record<string, Product> = {};
// Orders this run creates, deleted at the end with its requests so the demo data stays as seeded.
const made: string[] = [];
const startedAt = new Date();
let tallyBefore: Record<string, unknown>;
let companiesBefore: Record<string, unknown>[];
let app: NestFastifyApplication;
let customer: Headers;
let agent: Headers;
let admin: Headers;
let sales: Headers;

const request = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: object, headers: Headers = {}) =>
  app.inject({ method, url, payload, headers });
const bearer = async (role: 'agent' | 'customer', loginId: string, password: string) => ({
  authorization: `Bearer ${(await request('POST', '/v1/auth/app/login', { role, loginId, password })).json().accessToken}`,
});
const office = async (email: string) => {
  const login = await request('POST', '/v1/auth/web/login', { email, password: 'Admin@123' }, webHeaders);
  return { ...webHeaders, ...company, cookie: login.cookies.map((c) => `${c.name}=${c.value}`).join('; ') };
};
const line = (shortNo: string, qty: number, cut: object = {}) => {
  const p = catalogue[shortNo]!;
  return {
    productId: p.id,
    color: p.colors[0],
    size: p.sizes[0],
    gsm: p.gsm[0],
    qty,
    tan: null,
    cutPiece: null,
    cutLen: null,
    ...cut,
  };
};
const checkout = (patch: object = {}) => ({
  customerId: null,
  payMode: 'Normal',
  deliveryMode: 'Ready Delivery',
  deliveryDate: null,
  transport: '',
  deliveryPlace: '',
  remarks: '',
  ...patch,
});
const detail = async (id: string) => (await request('GET', `/v1/orders/${id}`, undefined, admin)).json();
// An approved order's own label: the ORD number Tally's voucher references cite.
const ordRef = async (id: string) => (await detail(id)).ref as string;
const resetCarts = () =>
  adminDb.query(
    `delete from app.carts where user_id in (select id from app.users where login_id in ('CUST-2001', 'AGT-1001'))`,
  );

async function place(headers: Headers) {
  const res = await request('POST', '/v1/me/orders', undefined, headers);
  if (res.statusCode === 201) made.push(res.json().id);
  return res;
}

// P1 500 m + P13 600 m, the cart the prototype's figures are documented with.
async function placeDocumentedOrder(payMode: 'Normal' | 'Proforma' = 'Normal') {
  await request('POST', '/v1/cart/lines', line('CP-40-PRM', 500), customer);
  await request('POST', '/v1/cart/lines', line('ST-PV', 600), customer);
  await request('PUT', '/v1/cart/checkout', checkout({ payMode }), customer);
  const placed = await place(customer);
  expect(placed.statusCode).toBe(201);
  return placed.json() as { id: string; ref: string; requestNo: string; total: number };
}

// Approves the documented order and packs it exactly as ordered: 10 × 50 m of the poplin, 12 × 50 m of the suiting.
async function packedOrder(payMode: 'Normal' | 'Proforma' = 'Normal') {
  const placed = await placeDocumentedOrder(payMode);
  await request('POST', `/v1/orders/${placed.id}/approve`, { version: 1 }, admin);
  const slip = await packSlip(placed.id, [10, 12]);
  // Tally knows the order by the ORD it took on approval, not by the request it was placed under.
  return {
    ...placed,
    ref: await ordRef(placed.id),
    slip: (await request('POST', `/v1/packing-slips/${slip.id}/complete`, { version: slip.version }, admin)).json(),
  };
}

async function packSlip(orderId: string, counts: number[], headers: Headers = admin) {
  const {
    ref: _,
    serialNo: __,
    order: ___,
    ...draft
  } = (await request('GET', `/v1/packing-slips/new?orderId=${orderId}`, undefined, headers)).json();
  const qualities = draft.qualities.map((q: object, i: number) => ({
    ...q,
    pieces: Array.from({ length: counts[i] ?? 0 }, () => ({ sortNo: '', metres: 50 })),
  }));
  const res = await request('POST', '/v1/packing-slips', { ...draft, orderId, qualities }, headers);
  expect(res.statusCode).toBe(201);
  return res.json();
}

// A sales voucher as the connector posts it, for the documented order unless told otherwise.
const voucher = (order: { ref: string }, over: object = {}) => ({
  guid: `test-${Date.now()}-${randomInt(0, 1_000_000)}`,
  number: `INV-T${Date.now()}${randomInt(0, 1000)}`,
  date: new Date().toISOString().slice(0, 10),
  orderRef: order.ref,
  party: 'Sri Lakshmi Textiles',
  gstin: '',
  subtotal: 177800,
  discount: 5334,
  taxable: 172466,
  cgst: 8345,
  sgst: 8345,
  igst: 0,
  total: 189156,
  transport: 'Centuary logistics',
  bookedTo: 'Erode',
  lr: '',
  cancelled: false,
  ...over,
});

// Issues a connector key and speaks for the connector with it.
async function connector() {
  const headers = { authorization: `Bearer ${(await request('POST', '/v1/tally/key', undefined, admin)).json().key}` };
  return {
    headers,
    run: async (type = 'Invoices', commandId: string | null = null, companyId = DEFAULT_COMPANY_ID) =>
      (
        await request(
          'POST',
          '/v1/connector/tally/runs',
          { companyId, direction: 'pull', type, trigger: commandId ? 'manual' : 'auto', commandId },
          headers,
        )
      ).json().id as string,
    post: (kind: 'invoices' | 'receipts' | 'sales-orders', runId: string, vouchers: object[]) =>
      request('POST', `/v1/connector/tally/${kind}`, { runId, vouchers }, headers),
    finish: (runId: string) =>
      request(
        'POST',
        `/v1/connector/tally/runs/${runId}/finish`,
        { status: 'Success', error: '', cursors: {} },
        headers,
      ),
  };
}

const invoiceOf = async (orderId: string) => {
  const order = await detail(orderId);
  return (await request('GET', `/v1/invoices/${order.documents.at(-1).id}`, undefined, admin)).json();
};

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await configureApp(app);
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  await adminDb.connect();
  await adminDb.query(`delete from app.login_events where ip = '127.0.0.1'`);
  customer = await bearer('customer', 'CUST-2001', 'Cust@123');
  agent = { ...(await bearer('agent', 'AGT-1001', 'Agent@123')), ...company };
  admin = await office('admin@centuary.in');
  sales = await office('sales@centuary.in');
  for (const p of (await request('GET', '/v1/catalog', undefined, customer)).json().products) catalogue[p.shortNo] = p;
  tallyBefore = (await adminDb.query('select * from app.tally_settings')).rows[0];
  companiesBefore = (
    await adminDb.query(
      'select id, tally_guid, tally_snapshot, loaded_at, last_sync_at, cursors, tally_lists from app.companies',
    )
  ).rows;
});

beforeEach(resetCarts);

afterEach(async () => {
  await adminDb.query(`delete from app.tally_runs where status = 'Running' and started_at >= $1`, [startedAt]);
});

afterAll(async () => {
  assertLocalDatabase(process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL);
  await resetCarts();
  try {
    await adminDb.query('alter table app.orders disable trigger trg_prevent_order_delete');
    await adminDb.query('delete from app.orders where id = any($1)', [made]);
  } finally {
    await adminDb.query('alter table app.orders enable trigger trg_prevent_order_delete');
  }
  await adminDb.query("delete from app.invoices where number like 'INV-H%' or number like 'INV-C%' or number like 'INV-T%'");
  await adminDb.query('delete from app.tally_proformas where created_at >= $1', [startedAt]);
  await adminDb.query('delete from app.sample_requests where created_at >= $1', [startedAt]);
  await adminDb.query('delete from app.pricelist_requests where created_at >= $1', [startedAt]);
  await adminDb.query('delete from app.tally_commands where requested_at >= $1', [startedAt]);
  await adminDb.query('delete from app.tally_outbox where created_at >= $1', [startedAt]);
  await adminDb.query('delete from app.tally_errors where at >= $1', [startedAt]);
  await adminDb.query('delete from app.tally_runs where started_at >= $1', [startedAt]);
  const restored = ['key_hash', 'key_hint', 'key_issued_at', 'seen_at', 'connector_version', 'tally_reachable'];
  const restoredSets = restored.map((k, i) => `${k} = $${i + 1}`).join(', ');
  await adminDb.query(
    `update app.tally_settings set ${restoredSets}`,
    restored.map((k) => tallyBefore[k]),
  );
  await companiesBefore.reduce<Promise<void>>(
    (chain, c) =>
      chain.then(async () => {
        await adminDb.query(
          'update app.companies set tally_guid = $2, tally_snapshot = $3, loaded_at = $4, last_sync_at = $5, cursors = $6, tally_lists = $7 where id = $1',
          [c.id, c.tally_guid, c.tally_snapshot, c.loaded_at, c.last_sync_at, c.cursors, c.tally_lists],
        );
      }),
    Promise.resolve(),
  );
  await adminDb.end();
  await app.close();
});

describe('cart', () => {
  it('merges the same fabric and cut, turns a stepped tan line into metres and removes a line at 0', async () => {
    await request('POST', '/v1/cart/lines', line('CP-40-PRM', 500), customer);
    const merged = (await request('POST', '/v1/cart/lines', line('CP-40-PRM', 100), customer)).json();
    expect(merged.lines).toHaveLength(1);
    expect(merged.lines[0].qty).toBe(600);

    const withTan = (
      await request('POST', '/v1/cart/lines', line('CP-40-PRM', 1, { tan: 4, cutPiece: 30 }), customer)
    ).json();
    const tan = withTan.lines.find((l: { tan: number | null }) => l.tan === 4);
    expect(tan.qty).toBe(120);
    const stepped = (await request('PUT', `/v1/cart/lines/${tan.id}/qty`, { qty: 170 }, customer)).json();
    expect(stepped.lines.find((l: { id: string }) => l.id === tan.id)).toMatchObject({
      qty: 170,
      tan: null,
      cutPiece: null,
      cutLen: 30,
    });
    expect((await request('PUT', `/v1/cart/lines/${tan.id}/qty`, { qty: 0 }, customer)).json().lines).toHaveLength(1);
  });

  it('starts with full checkout defaults and no longer asks for a colour, size or GSM', async () => {
    expect((await request('GET', '/v1/cart', undefined, customer)).json().checkout).toEqual(checkout());
    // A line with no variant is accepted; a colour the fabric does not offer is dropped rather than refused.
    const bare = { productId: catalogue['CP-40-PRM']!.id, qty: 100, tan: null, cutPiece: null, cutLen: null };
    const added = await request('POST', '/v1/cart/lines', bare, customer);
    expect(added.statusCode).toBe(201);
    expect(added.json().lines[0]).toMatchObject({ color: null, size: null, gsm: null, qty: 100 });
    const stray = (
      await request(
        'POST',
        '/v1/cart/lines',
        line('CP-40-PRM', 50, { color: 'Purple', size: null, gsm: null }),
        customer,
      )
    ).json();
    expect(stray.lines).toHaveLength(1);
    expect(stray.lines[0]).toMatchObject({ color: null, qty: 150 });
    // The typed delivery place travels with the checkout.
    const saved = (
      await request('PUT', '/v1/cart/checkout', checkout({ deliveryPlace: 'Godown, Salem' }), customer)
    ).json();
    expect(saved.checkout.deliveryPlace).toBe('Godown, Salem');
  });
});

describe('placing orders', () => {
  // Display-only discounts (commit bfbf06f): volume/proforma discounts stay on the offer badge, not deducted from stored totals.
  it('stores the documented totals: ₹1,77,800 with display-only volume and proforma offers', async () => {
    const normal = await placeDocumentedOrder();
    expect(normal.total).toBe(177800);
    // A request is placed under its own REQ number; the ORD number comes only when the office approves it.
    expect(normal.ref).toMatch(/^REQ-\d+$/);
    expect(normal.requestNo).toBe(normal.ref);
    const proforma = await placeDocumentedOrder('Proforma');
    expect(proforma.total).toBe(177800);

    const stored = await detail(proforma.id);
    // A sales order is booked at the value of its goods: no tax is worked out, so the total is the taxable value.
    expect(stored.totals).toMatchObject({
      subtotal: 177800,
      discount: 0,
      proformaDiscount: 0,
      taxable: 177800,
      cgst: 0,
      sgst: 0,
      igst: 0,
      gst: 0,
      total: 177800,
    });
    expect(stored.proforma).toEqual({ label: 'Proforma advance — 5% off', pct: 5 });
    expect(stored.timeline[0]).toMatchObject({ state: 'Pending Approval', done: true, current: true, notes: [] });
    expect((await request('GET', '/v1/cart', undefined, customer)).json().lines).toHaveLength(0);
  });

  it('answers a retried placement with the order it already made', async () => {
    await request('POST', '/v1/cart/lines', line('VL-80', 400), customer);
    const key = { ...customer, 'idempotency-key': `retry-${Date.now()}` };
    const first = await place(key);
    const retry = await place(key);
    expect(retry.statusCode).toBe(201);
    expect(retry.json().id).toBe(first.json().id);
  });

  it('needs a dispatch date from today on for a scheduled order', async () => {
    await request('POST', '/v1/cart/lines', line('VL-80', 400), customer);
    await request('PUT', '/v1/cart/checkout', checkout({ deliveryMode: 'Scheduled Delivery' }), customer);
    expect((await place(customer)).json().errors).toEqual([
      { path: 'deliveryDate', message: 'Choose a scheduled dispatch date to continue' },
    ]);
    await request(
      'PUT',
      '/v1/cart/checkout',
      checkout({ deliveryMode: 'Scheduled Delivery', deliveryDate: '2020-01-01' }),
      customer,
    );
    expect((await place(customer)).json().errors).toEqual([
      { path: 'deliveryDate', message: 'Choose today or a later date' },
    ]);
  });

  it("lets an agent order only for their own customers, in the agent's name", async () => {
    await request('POST', '/v1/cart/lines', line('RY-140', 900), agent);
    expect((await place(agent)).json().errors[0].path).toBe('customerId');
    const { rows } = await adminDb.query(
      `select c.id from app.customers c join app.users u on u.id = c.user_id where u.login_id in ('CUST-2001', 'CUST-2005') order by u.login_id`,
    );
    expect((await request('PUT', '/v1/cart/checkout', checkout({ customerId: rows[1].id }), agent)).statusCode).toBe(
      400,
    );
    await request('PUT', '/v1/cart/checkout', checkout({ customerId: rows[0].id }), agent);
    const placed = (await place(agent)).json();
    expect(placed.business).toBe('Sri Lakshmi Textiles');
    const order = await detail(placed.id);
    expect(order).toMatchObject({ placedBy: 'Ramesh Kumar', agent: { name: 'Ramesh Kumar' } });
    expect(order.timeline[0].notes).toEqual(['Placed by Ramesh Kumar']);
  });

  it("gives a salesperson's order the best proforma offer and the chosen size and GSM", async () => {
    const options = (await request('GET', '/v1/orders/new', undefined, sales)).json();
    const party = options.customers.find((c: { business: string }) => c.business === 'Bharathi Mills Stores');
    const poplin = catalogue['CP-40-PRM']!;
    const placed = await request(
      'POST',
      '/v1/orders',
      {
        salespersonId: options.salespersons[0].id,
        customerId: party.id,
        agentId: null,
        lines: [
          { productId: poplin.id, color: 'White', size: poplin.sizes[1], gsm: poplin.gsm[1], tan: 10, cutPiece: 100 },
        ],
        payMode: 'Proforma',
        deliveryMode: 'Ready Delivery',
        deliveryDate: null,
        transport: 'KPN Travels, Erode',
        remarks: '',
      },
      sales,
    );
    expect(placed.statusCode).toBe(201);
    made.push(placed.json().id);
    const order = await detail(placed.json().id);
    expect(order).toMatchObject({
      placedBy: `${options.salespersons[0].name} (Salesperson)`,
      agent: null,
      proforma: { pct: 5 },
    });
    expect(order.lines[0]).toMatchObject({
      qty: 1000,
      tan: 10,
      cutPiece: 100,
      size: poplin.sizes[1],
      gsm: poplin.gsm[1],
    });
  });
});

describe('order transitions', () => {
  it('approves, part-approves with restated totals, and refuses a stale screen', async () => {
    const whole = await placeDocumentedOrder();
    const approved = (await request('POST', `/v1/orders/${whole.id}/approve`, { version: 1 }, admin)).json();
    expect(approved.status).toBe('Approved');
    expect(
      (await request('POST', `/v1/orders/${whole.id}/approve`, { version: approved.version }, admin)).statusCode,
    ).toBe(409);

    const partial = await placeDocumentedOrder();
    expect((await request('POST', `/v1/orders/${partial.id}/approve`, { version: 99 }, admin)).json().code).toBe(
      'version_conflict',
    );
    const lines = [
      { ok: true, reason: '' },
      { ok: false, reason: 'Navy out of stock' },
    ];
    const decided = (
      await request('POST', `/v1/orders/${partial.id}/partial-approve`, { version: 1, lines }, admin)
    ).json();
    expect(decided).toMatchObject({ status: 'Approved', partial: true });
    expect(decided.lines[1]).toMatchObject({ lineStatus: 'rejected', rejectReason: 'Navy out of stock' });
    expect(decided.totals.total).toBe(lineTotals([{ qty: 500, price: 118, gstRate: 5 }]).taxable);
    expect(decided.timeline.find((s: { state: string }) => s.state === 'Approved').notes).toEqual([
      'Partially fulfilled — 1 line(s) held back',
    ]);
  });

  it('rejects an order whose every line is rejected, and holds, resumes and rejects with reasons', async () => {
    const all = await placeDocumentedOrder();
    const lines = [
      { ok: false, reason: 'A' },
      { ok: false, reason: 'B' },
    ];
    const rejected = (
      await request('POST', `/v1/orders/${all.id}/partial-approve`, { version: 1, lines }, admin)
    ).json();
    expect(rejected).toMatchObject({ status: 'Rejected', rejectReason: 'All lines rejected: A; B' });

    const held = await placeDocumentedOrder();
    const onHold = (
      await request('POST', `/v1/orders/${held.id}/hold`, { version: 1, reason: 'Awaiting stock' }, admin)
    ).json();
    expect(onHold).toMatchObject({ status: 'On Hold', holdReason: 'Awaiting stock' });
    const resumed = (await request('POST', `/v1/orders/${held.id}/resume`, { version: onHold.version }, admin)).json();
    expect(resumed.status).toBe('Pending Approval');
    const final = (
      await request('POST', `/v1/orders/${held.id}/reject`, { version: resumed.version, reason: 'Credit limit' }, admin)
    ).json();
    expect(final.timeline.map((s: { state: string; notes: string[] }) => [s.state, s.notes])).toEqual([
      ['Pending Approval', ['Resumed from hold']],
      ['On Hold', ['Awaiting stock']],
      ['Rejected', ['Credit limit']],
    ]);
  });

  it('keeps rejected requests on their own list and re-requests one whole', async () => {
    const placed = await placeDocumentedOrder();
    const rejected = (
      await request('POST', `/v1/orders/${placed.id}/reject`, { version: 1, reason: 'Navy shade unavailable' }, admin)
    ).json();
    expect(rejected).toMatchObject({ status: 'Rejected', rejectReason: 'Navy shade unavailable' });

    const onRejected = (await request('GET', '/v1/orders?stage=rejected', undefined, admin)).json();
    const ids = (page: { items: { id: string }[] }) => page.items.map((r: { id: string }) => r.id);
    const list = async (stage: string) =>
      ids((await request('GET', `/v1/orders?stage=${stage}`, undefined, admin)).json());
    expect(ids(onRejected)).toContain(placed.id);
    expect(await list('requests')).not.toContain(placed.id);
    expect(await list('orders')).not.toContain(placed.id);

    const row = onRejected.items.find((r: { id: string }) => r.id === placed.id)!;
    const back = (await request('POST', `/v1/orders/${placed.id}/re-request`, { version: row.version }, admin)).json();
    expect(back).toMatchObject({ status: 'Pending Approval', rejectReason: '', holdReason: '', partial: false });
    expect(back.lines.map((l: { lineStatus: string; rejectReason: string }) => [l.lineStatus, l.rejectReason])).toEqual(
      [
        ['approved', ''],
        ['approved', ''],
      ],
    );
    expect(await list('requests')).toContain(placed.id);

    // Lines held back one by one come back ordered, so the request is worth its full value again.
    const all = await placeDocumentedOrder();
    const decisions = [
      { ok: false, reason: 'A' },
      { ok: false, reason: 'B' },
    ];
    const dropped = (
      await request('POST', `/v1/orders/${all.id}/partial-approve`, { version: 1, lines: decisions }, admin)
    ).json();
    expect(dropped.totals.total).toBe(0);
    const revived = (
      await request('POST', `/v1/orders/${all.id}/re-request`, { version: dropped.version }, admin)
    ).json();
    expect(revived.totals.total).toBe(all.total);
    expect(revived.timeline.find((s: { state: string }) => s.state === 'Pending Approval').notes).toContain(
      'Re-requested for approval',
    );
    // Only an approval decision may be taken back, and only once.
    expect(
      (await request('POST', `/v1/orders/${all.id}/re-request`, { version: revived.version }, admin)).statusCode,
    ).toBe(409);
  });

  it('tags only after approval, restates edited lines, and closes only a dispatched order', async () => {
    const placed = await placeDocumentedOrder();
    expect(
      (await request('PUT', `/v1/orders/${placed.id}/tags`, { version: 1, tags: ['Urgent order'] }, admin)).statusCode,
    ).toBe(409);
    const approved = (await request('POST', `/v1/orders/${placed.id}/approve`, { version: 1 }, admin)).json();
    const tagged = (
      await request('PUT', `/v1/orders/${placed.id}/tags`, { version: approved.version, tags: ['Urgent order'] }, admin)
    ).json();
    expect(tagged.tags).toEqual(['Urgent order']);

    const edit = {
      version: tagged.version,
      lines: [
        { qty: 450, price: 118 },
        { qty: 600, price: 190 },
      ],
      cutLength: 30,
      tax: { cgst: 500, sgst: 500, igst: 0 },
    };
    const edited = (await request('PUT', `/v1/orders/${placed.id}/lines`, edit, admin)).json();
    const goods = orderValue([
      { qty: 450, price: 118 },
      { qty: 600, price: 190 },
    ]);
    // Nothing is worked out from the products' rates: only the ₹500 + ₹500 the office typed rides on the value of the goods.
    expect(edited.totals).toMatchObject({
      ...goods,
      cgst: 500,
      sgst: 500,
      igst: 0,
      gst: 1000,
      total: goods.taxable + 1000,
    });
    expect(edited.cutLength).toBe(30);
    expect(edited.timeline.find((s: { state: string }) => s.state === 'Approved').notes).toEqual(['Order edited']);

    expect(
      (await request('POST', `/v1/orders/${placed.id}/close`, { version: edited.version }, admin)).statusCode,
    ).toBe(409);
    await adminDb.query(`update app.orders set status = 'Dispatched' where id = $1`, [placed.id]);
    // Without >= 80% packed slips or a >= 80% direct Tally invoice, closing stays blocked even in Dispatched.
    expect(
      (await request('POST', `/v1/orders/${placed.id}/close`, { version: edited.version }, admin)).statusCode,
    ).toBe(409);
  });

  it('withdraws an order into the cart, places it again under the same number, and cancels it', async () => {
    const placed = await placeDocumentedOrder();
    await request('POST', '/v1/cart/lines', line('VL-80', 400), customer);
    const cart = (await request('POST', `/v1/me/orders/${placed.id}/withdraw`, { version: 1 }, customer)).json();
    expect(cart.editing).toEqual({ id: placed.id, ref: placed.ref });
    expect(cart.lines).toHaveLength(2);
    const listed = (res: { json: () => { items: { id: string }[] } }) =>
      res.json().items.some((o) => o.id === placed.id);
    expect(listed(await request('GET', '/v1/orders?stage=requests&limit=500', undefined, admin))).toBe(false);
    expect(listed(await request('GET', '/v1/me/orders', undefined, customer))).toBe(false);
    expect((await request('POST', `/v1/orders/${placed.id}/approve`, { version: 2 }, admin)).statusCode).toBe(409);

    await request('PUT', `/v1/cart/lines/${cart.lines[0].id}/qty`, { qty: 550 }, customer);
    expect((await place(customer)).json().ref).toBe(placed.ref);
    const again = await detail(placed.id);
    expect(again.withdrawn).toBe(false);
    expect(again.timeline[0].notes).toEqual(['Order edited']);

    const cancelled = (
      await request('POST', `/v1/me/orders/${placed.id}/cancel`, { version: again.version }, customer)
    ).json();
    expect(cancelled.timeline.at(-1)).toMatchObject({
      state: 'Cancelled',
      current: true,
      notes: ['Cancelled by customer'],
    });
    expect(
      (await request('POST', `/v1/me/orders/${placed.id}/cancel`, { version: cancelled.version }, customer)).statusCode,
    ).toBe(409);
  });
});

describe('packing and invoicing', () => {
  it('fills a slip from the order, completes packing and prices an office copy from the slip', async () => {
    const placed = await placeDocumentedOrder();
    await request('POST', `/v1/orders/${placed.id}/approve`, { version: 1 }, admin);
    const draft = (await request('GET', `/v1/packing-slips/new?orderId=${placed.id}`, undefined, admin)).json();
    expect(draft.qualities.map((q: { quality: string; rate: number }) => [q.quality, q.rate])).toEqual([
      ['Premium Cotton Poplin 40s · White', 118],
      ['Poly Viscose Suiting · Charcoal', 198],
    ]);
    expect(draft).toMatchObject({ contractNo: await ordRef(placed.id), order: { orderedMetres: 1100 } });

    const empty = await packSlip(placed.id, []);
    expect(
      (await request('POST', `/v1/packing-slips/${empty.id}/complete`, { version: empty.version }, admin)).json()
        .errors,
    ).toEqual([{ path: 'qualities', message: 'Enter at least one piece to complete packing' }]);
    expect((await request('DELETE', `/v1/packing-slips/${empty.id}`, undefined, admin)).statusCode).toBe(204);

    const slip = await packSlip(placed.id, [10, 12]);
    const done = (
      await request('POST', `/v1/packing-slips/${slip.id}/complete`, { version: slip.version }, admin)
    ).json();
    expect(done).toMatchObject({ status: 'Completed', totals: { pieces: 22, metres: 1100, sqMtr: 1265 } });
    expect((await request('DELETE', `/v1/packing-slips/${slip.id}`, undefined, admin)).statusCode).toBe(409);

    const packed = await detail(placed.id);
    expect(packed.status).toBe('Packed');
    expect(packed.timeline.find((s: { state: string }) => s.state === 'Packed').notes).toEqual([
      `Packing slip ${slip.ref} completed (1100 m, 22 pcs)`,
      'Fully packed (1100 / 1100 m) · 1 completed',
    ]);
    expect(
      (await request('POST', `/v1/orders/${placed.id}/proforma`, { version: packed.version, slipId: slip.id }, admin))
        .statusCode,
    ).toBe(409);

    const copied = (
      await request(
        'POST',
        `/v1/orders/${placed.id}/invoice-copies`,
        { version: packed.version, slipId: slip.id },
        admin,
      )
    ).json();
    expect(copied.status).toBe('Packed');
    expect(copied.documents).toEqual([expect.objectContaining({ source: 'app', slipRef: slip.ref })]);
    expect(copied.timeline.find((s: { state: string }) => s.state === 'Packed').notes).toContain(
      `Invoice copy raised from ${slip.ref} (office use)`,
    );
    const copy = await invoiceOf(placed.id);
    expect(copy).toMatchObject({ source: 'app', number: null, fromPacking: true, figures: { total: 195006 } });
    expect(copy.lines.map((l: { metres: number; rate: number }) => [l.metres, l.rate])).toEqual([
      [500, 118],
      [600, 198],
    ]);
    const book = (await request('GET', '/v1/invoices?limit=500', undefined, admin)).json();
    expect(book.items.some((i: { id: string }) => i.id === copy.id)).toBe(false);
    expect(book.officeCopies).toBeGreaterThan(0);
    expect(
      (
        await request(
          'POST',
          `/v1/orders/${placed.id}/invoice-copies`,
          { version: copied.version, slipId: slip.id },
          admin,
        )
      ).statusCode,
    ).toBe(409);
  });

  it('restates an office copy when its slip changes, unless the office corrected the copy', async () => {
    const { id, slip } = await packedOrder();
    await request(
      'POST',
      `/v1/orders/${id}/invoice-copies`,
      { version: (await detail(id)).version, slipId: slip.id },
      admin,
    );
    const repack = async (poplinPieces: number, version: number) => {
      const qualities = slip.qualities.map((q: object, i: number) => ({
        ...q,
        pieces: Array.from({ length: i ? 12 : poplinPieces }, () => ({ sortNo: '', metres: 50 })),
      }));
      return (await request('PUT', `/v1/packing-slips/${slip.id}`, { ...slip, version, qualities }, admin)).json();
    };
    const short = await repack(9, slip.version);
    expect((await invoiceOf(id)).figures.total).toBe(
      lineTotals([
        { qty: 450, price: 118, gstRate: 5 },
        { qty: 600, price: 198, gstRate: 12 },
      ]).total,
    );

    const copy = await invoiceOf(id);
    const edit = { version: copy.version, cgst: 8000, sgst: 8000, total: 175000, note: 'Rate agreed on call' };
    expect((await request('PUT', `/v1/invoices/${copy.id}`, edit, admin)).json()).toMatchObject({
      figures: { total: 175000 },
      edited: { note: 'Rate agreed on call' },
    });
    await repack(10, short.version);
    expect(await invoiceOf(id)).toMatchObject({
      figures: { total: 175000 },
      needsReview: true,
      restated: { total: 195006 },
    });
  });

  it('raises a proforma against a packed slip, confirms the advance and credits it to the office copy', async () => {
    const { id, slip } = await packedOrder('Proforma');
    const packed = await detail(id);
    expect(
      (await request('POST', `/v1/orders/${id}/invoice-copies`, { version: packed.version, slipId: slip.id }, admin))
        .statusCode,
    ).toBe(409);
    const raised = (
      await request('POST', `/v1/orders/${id}/proforma`, { version: packed.version, slipId: slip.id }, admin)
    ).json();
    // Display-only discounts (bfbf06f): proformaDue and invoice copy both match full goods + GST (195006).
    expect(raised).toMatchObject({ status: 'Proforma Invoice', proformaSlipId: slip.id, proformaDue: 195006 });
    expect(raised.timeline.find((s: { state: string }) => s.state === 'Proforma Invoice').notes).toEqual([
      `Proforma invoice raised for ${slip.ref} — awaiting advance`,
    ]);

    const advance = {
      version: raised.version,
      method: 'UPI',
      ref: 'UPI/774102239',
      amount: 195006,
      notes: 'Full advance',
    };
    const confirmed = (await request('POST', `/v1/orders/${id}/advance`, advance, admin)).json();
    expect(confirmed).toMatchObject({ status: 'Payment Confirmed', advance: { method: 'UPI', amount: 195006 } });
    expect(confirmed.timeline.find((s: { state: string }) => s.state === 'Payment Confirmed').notes).toEqual([
      `UPI UPI/774102239 — ${INR(195006)} received`,
    ]);

    await request('POST', `/v1/orders/${id}/invoice-copies`, { version: confirmed.version, slipId: slip.id }, admin);
    const copy = await invoiceOf(id);
    expect(copy).toMatchObject({ figures: { total: 195006, proformaPct: 5 }, paid: 195006, payStatus: 'Fully Paid' });
    expect(copy.payments).toEqual([
      expect.objectContaining({ method: 'UPI', amount: 195006, notes: 'Proforma advance' }),
    ]);
  });

  it('dispatches an invoiced order by its LR number and settles it through payments', async () => {
    const order = await packedOrder();
    const { id } = order;
    const tally = await connector();
    const runId = await tally.run();
    await tally.post('invoices', runId, [voucher(order)]);
    await tally.finish(runId);
    const invoiceId = (await detail(id)).documents[0].id;
    const pay = (version: number, amount: number) =>
      request(
        'POST',
        `/v1/invoices/${invoiceId}/payments`,
        { version, method: 'NEFT', ref: 'NEFT/SBIN/1', amount, notes: '' },
        admin,
      );
    const part = (await pay(1, 100000)).json();
    expect(part).toMatchObject({ paid: 100000, payStatus: 'Partially Paid' });
    expect((await pay(part.version, 999999)).json().errors).toEqual([
      { path: 'amount', message: `Amount exceeds balance of ${INR(89156)}` },
    ]);
    expect((await pay(1, 89156)).statusCode).toBe(409);
    const full = (await pay(part.version, 89156)).json();
    expect(full.payStatus).toBe('Fully Paid');
    await request('POST', `/v1/invoices/${invoiceId}/verify`, { version: full.version }, admin);

    const dispatched = (
      await request(
        'POST',
        `/v1/orders/${id}/dispatch`,
        { version: (await detail(id)).version, lr: 'TN-LR-448120' },
        admin,
      )
    ).json();
    expect(dispatched).toMatchObject({ status: 'Closed', lr: 'TN-LR-448120' });
    expect(dispatched.timeline.find((s: { state: string }) => s.state === 'Dispatched').notes).toEqual([
      'LR TN-LR-448120 entered in Tally',
    ]);
    const settled = await detail(id);
    expect(settled.status).toBe('Closed');
    expect((await invoiceOf(id)).payStatus).toBe('Closed');
  });

  it('gates full packing at 100%, auto-closes on LR dispatch, exposes proforma book, and blocks manual close below 100%', async () => {
    // 1. 300 / 300 m packed (100%) -> Fully packed, auto-closes on LR dispatch & closes its invoice.
    await request('PUT', '/v1/cart/checkout', checkout({ payMode: 'Normal' }), customer);
    await request('POST', '/v1/cart/lines', line('CP-40-PRM', 300), customer);
    const fullEnough = (await place(customer)).json();
    await request('POST', `/v1/orders/${fullEnough.id}/approve`, { version: 1 }, admin);
    const slip1 = await packSlip(fullEnough.id, [6]); // 6 x 50 m = 300 / 300 m (100%)
    await request('POST', `/v1/packing-slips/${slip1.id}/complete`, { version: slip1.version }, admin);
    const afterPack = await detail(fullEnough.id);
    expect(afterPack.fullyPacked).toBe(true);
    expect(afterPack.timeline.find((s: { state: string }) => s.state === 'Packed').notes).toContain(
      'Fully packed (300 / 300 m) · 1 completed',
    );
    const ref1 = await ordRef(fullEnough.id);
    const tally = await connector();
    const runId = await tally.run();
    const invFull = voucher({ ref: ref1 }, { lr: 'TN-LR-AUTO80' });
    await tally.post('invoices', runId, [invFull]);
    await tally.post('receipts', runId, [
      {
        guid: `rcpt-full-${Date.now()}`,
        number: `RCPT-AUTO80-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        party: 'Sri Lakshmi Textiles',
        method: 'NEFT',
        ref: 'NEFT/AUTO80/1',
        bills: [{ number: invFull.number, amount: invFull.total }],
        cancelled: false,
      },
    ]);
    await tally.finish(runId);
    const dispatched = await detail(fullEnough.id);
    expect(dispatched).toMatchObject({ status: 'Closed', lr: 'TN-LR-AUTO80', fullyPacked: true });

    const closedInv = await invoiceOf(fullEnough.id);
    expect(closedInv).toMatchObject({ payStatus: 'Closed', hasProforma: true, defaultSlipId: slip1.id });
    const payOverview = (await request('GET', '/v1/payments', undefined, admin)).json();
    expect(payOverview.queue.some((r: { id: string }) => r.id === closedInv.id)).toBe(false);

    // Proforma book & post-payment proforma detail show exact packed metres and closed payment status.
    const pfList = (await request('GET', `/v1/invoices/proformas?q=${encodeURIComponent(ref1)}`, undefined, admin)).json();
    expect(pfList.items).toEqual([
      expect.objectContaining({
        orderId: fullEnough.id,
        slipId: slip1.id,
        orderedMetres: 300,
        packedMetres: 300,
        payStatus: 'Closed',
      }),
    ]);
    const pfDetail = (await request('GET', `/v1/invoices/proformas/${fullEnough.id}?slipId=${slip1.id}`, undefined, admin)).json();
    expect(pfDetail).toMatchObject({
      orderId: fullEnough.id,
      slipId: slip1.id,
      orderedMetres: 300,
      packedMetres: 300,
      payStatus: 'Closed',
      tallyInvoiceNumber: invFull.number,
    });

    // 2. 100 / 150 m packed (66.7% < 80%) -> Partially packed, proformaDue prices 100 m packed, manual close is blocked (409).
    await request('PUT', '/v1/cart/checkout', checkout({ payMode: 'Proforma' }), customer);
    await request('POST', '/v1/cart/lines', line('CP-40-PRM', 150), customer);
    const shortOrder = (await place(customer)).json();
    await request('POST', `/v1/orders/${shortOrder.id}/approve`, { version: 1 }, admin);
    const slip2 = await packSlip(shortOrder.id, [2]); // 2 x 50 m = 100 / 150 m (66.7%)
    await request('POST', `/v1/packing-slips/${slip2.id}/complete`, { version: slip2.version }, admin);
    const shortDetail = await detail(shortOrder.id);
    expect(shortDetail.fullyPacked).toBe(false);
    expect(shortDetail.proformaDue).toBe(lineTotals([{ qty: 100, price: catalogue['CP-40-PRM']!.price, gstRate: 5 }]).total);
    expect(shortDetail.timeline.find((s: { state: string }) => s.state === 'Packed').notes).toContain(
      'Partially packed (100 / 150 m) · 1 completed',
    );
    expect(
      (await request('POST', `/v1/orders/${shortOrder.id}/close`, { version: shortDetail.version }, admin)).statusCode,
    ).toBe(409);
  });
});

describe('sample and pricelist requests', () => {
  it('takes requests from both apps and lets the office work them one step at a time', async () => {
    const poplin = catalogue['CP-40-PRM']!;
    const sample = (headers: Headers, body: object) =>
      request('POST', '/v1/me/samples', { forSelf: false, customerId: null, notes: '', ...body }, headers);
    const own = await sample(agent, { forSelf: true, productIds: [poplin.id] });
    expect(own.json()).toMatchObject({
      forSelf: true,
      raisedBy: 'Ramesh Kumar',
      agentName: 'Ramesh Kumar',
      business: null,
    });
    const { rows } = await adminDb.query(
      `select c.id from app.customers c join app.users u on u.id = c.user_id where u.login_id = 'CUST-2005'`,
    );
    expect((await sample(agent, { customerId: rows[0].id, productIds: [poplin.id] })).json().errors[0].path).toBe(
      'customerId',
    );
    // Sample requests no longer ask for a colour.
    const theirs = (await sample(customer, { productIds: [poplin.id, catalogue['ST-PV']!.id] })).json();
    expect(theirs.colour).toBe('');
    expect(theirs).toMatchObject({
      business: 'Sri Lakshmi Textiles',
      agentName: 'Ramesh Kumar',
      raisedBy: 'Sri Lakshmi Textiles',
      status: 'Requested',
    });
    const mine = (await request('GET', '/v1/me/requests', undefined, agent)).json();
    expect(mine.samples.map((s: { id: string }) => s.id)).toEqual(expect.arrayContaining([own.json().id, theirs.id]));

    const step = (id: string, status: string) => request('POST', `/v1/samples/${id}/status`, { status }, admin);
    expect((await step(theirs.id, 'Dispatched')).statusCode).toBe(409);
    expect((await step(theirs.id, 'Approved')).json().status).toBe('Approved');
    expect((await step(theirs.id, 'Dispatched')).json().status).toBe('Dispatched');

    // "All categories" from a customer buying from two companies asks each of them.
    const list = (
      await request(
        'POST',
        '/v1/me/pricelists',
        { forSelf: false, customerId: null, categoryIds: [], notes: 'Festive rates' },
        customer,
      )
    ).json();
    const asked = (await request('GET', '/v1/me/requests', undefined, customer))
      .json()
      .pricelists.filter((p: { notes: string }) => p.notes === 'Festive rates');
    expect(asked).toHaveLength(2);
    expect((await request('GET', `/v1/me/pricelists/${list.id}/document`, undefined, customer)).statusCode).toBe(409);
    const sent = (await request('POST', `/v1/pricelists/${list.id}/status`, { status: 'Sent' }, admin)).json();
    expect(sent.sentAt).not.toBeNull();
    const document = await request('GET', `/v1/me/pricelists/${list.id}/document`, undefined, customer);
    expect(document.headers['content-type']).toContain('text/html');
    expect(document.body).toContain('PRICE LIST');
    expect(document.body).toContain('CP-40-PRM');
    expect(
      (
        await request(
          'GET',
          `/v1/me/pricelists/${list.id}/document`,
          undefined,
          await bearer('customer', 'CUST-2002', 'Cust@123'),
        )
      ).statusCode,
    ).toBe(404);
  });
});

describe('offers, reminders and party figures', () => {
  it('keeps proforma offers and the credit period', async () => {
    const offer = (
      await request(
        'POST',
        '/v1/offers',
        { label: `Test offer ${Date.now()}`, minAmount: 50000, pct: 2, note: '', active: true },
        admin,
      )
    ).json();
    expect((await request('PUT', `/v1/offers/${offer.id}/active`, { active: false }, admin)).json().active).toBe(false);
    expect((await request('DELETE', `/v1/offers/${offer.id}`, undefined, admin)).statusCode).toBe(204);
    expect(
      (await request('GET', '/v1/offers', undefined, admin))
        .json()
        .items.some((o: { id: string }) => o.id === offer.id),
    ).toBe(false);
    await adminDb.query('delete from app.proforma_offers where id = $1', [offer.id]);

    const longer = (
      await request('PUT', '/v1/settings/reminders', { remindersOn: true, reminderDays: 45 }, admin)
    ).json();
    expect(longer.preview.every((p: { reminder: { days: number } }) => p.reminder.days === 45)).toBe(true);
    await request('PUT', '/v1/settings/reminders', { remindersOn: true, reminderDays: 30 }, admin);
  });

  it('reads the documented figures from the invoice book', async () => {
    expect((await request('GET', '/v1/me/customer-home', undefined, customer)).json().outstanding).toBe(78781);
    const home = (await request('GET', '/v1/me/agent-home', undefined, agent)).json();
    expect(home.pending).toBe(306583);
    expect(home.debtors.find((d: { business: string }) => d.business === 'Sri Lakshmi Textiles')).toMatchObject({ business: 'Sri Lakshmi Textiles', amount: 78781 });
    const book = (await request('GET', '/v1/me/outstanding', undefined, agent)).json();
    expect(book.customers.map((c: { business: string; amount: number }) => [c.business, c.amount])).toEqual(
      expect.arrayContaining([
        ['Sri Lakshmi Textiles', 78781],
        ['Murugan Textile Traders', 39222],
        ['Bengaluru Apparels & Textiles', 188580],
      ]),
    );
  });
});

describe('figures read for one party or one page', () => {
  type Standing = { id: string; outstanding: number; latePayer: boolean };

  it('match the figures read for the whole company', async () => {
    const all = (await request('GET', '/v1/customers?limit=500', undefined, admin)).json().items as Standing[];
    expect(all.some((c) => c.outstanding > 0)).toBe(true);
    const byId = new Map(all.map((c) => [c.id, c]));
    // A one-row page and the drawer read only that customer's invoices.
    await Promise.all(
      Array.from({ length: Math.min(all.length, 6) }, (_, offset) =>
        (async () => {
          const [one] = (await request('GET', `/v1/customers?limit=1&offset=${offset}`, undefined, admin)).json()
            .items as Standing[];
          expect(one).toMatchObject({ outstanding: all[offset]!.outstanding, latePayer: all[offset]!.latePayer });
          const drawer = (await request('GET', `/v1/customers/${one!.id}`, undefined, admin)).json();
          expect(drawer).toMatchObject({ outstanding: one!.outstanding, latePayer: one!.latePayer });
        })(),
      ),
    );
    // The agent's list reads only their customers; the customer's home only its own.
    const mine = (await request('GET', '/v1/me/customers', undefined, agent)).json().items as Standing[];
    expect(mine.length).toBeGreaterThan(0);
    for (const c of mine)
      expect(c).toMatchObject({ outstanding: byId.get(c.id)!.outstanding, latePayer: byId.get(c.id)!.latePayer });
    const home = (await request('GET', '/v1/me/agent-home', undefined, agent)).json();
    for (const d of home.debtors) expect(d.amount).toBe(byId.get(d.id)!.outstanding);
  });

  it('total packing slips in SQL exactly as slipTotals does', async () => {
    const page = (await request('GET', '/v1/packing-slips?limit=500', undefined, admin)).json().items as {
      id: string;
      pieces: number;
      metres: number;
      qualities: number;
    }[];
    expect(page.length).toBeGreaterThan(0);
    await Promise.all(
      page.slice(0, 10).map(async (row) => {
        const slip = (await request('GET', `/v1/packing-slips/${row.id}`, undefined, admin)).json();
        const totals = slipTotals(slip);
        expect(row).toMatchObject({ pieces: totals.pieces, metres: totals.metres, qualities: slip.qualities.length });
      }),
    );
    const { rows } = await adminDb.query(
      `select s.qualities from app.packing_slips s join app.orders o on o.id = s.order_id where o.company_id = $1`,
      [DEFAULT_COMPANY_ID],
    );
    const metres = rows.reduce((sum, row) => sum + slipTotals(row).metres, 0);
    expect((await request('GET', '/v1/packing-slips/summary', undefined, admin)).json().metresPacked).toBe(
      Math.round(metres * 100) / 100,
    );
  });
});

describe('tally sync', () => {
  const tallyView = async () => (await request('GET', '/v1/tally', undefined, admin)).json();
  const today = new Date().toISOString().slice(0, 10);

  it('pulls a Tally invoice onto its order once, dispatches the order on its LR, and leaves other parties alone', async () => {
    const order = await packedOrder();
    const tally = await connector();
    const runId = await tally.run();
    const v = voucher(order);
    expect((await tally.post('invoices', runId, [v])).json()).toEqual({ accepted: 1, failed: 0 });
    const invoiced = await detail(order.id);
    expect(invoiced.status).toBe('Invoice Generated');
    expect(invoiced.timeline.find((s: { state: string }) => s.state === 'Invoice Generated').notes).toEqual([
      `Invoice ${v.number} generated in Tally — pulled by sync`,
    ]);
    expect(invoiced.documents).toEqual([expect.objectContaining({ source: 'tally', ref: v.number })]);

    expect((await tally.post('invoices', runId, [{ ...v, lr: 'TN-LR-501' }])).json()).toEqual({
      accepted: 1,
      failed: 0,
    });
    const dispatched = await detail(order.id);
    expect(dispatched).toMatchObject({ status: 'Closed', lr: 'TN-LR-501' });
    expect(dispatched.documents).toHaveLength(1);
    const walkIn = voucher({ ref: '' }, { party: 'Walk-in Party', gstin: '' });
    expect((await tally.post('invoices', runId, [walkIn])).json()).toEqual({ accepted: 1, failed: 0 });
    expect((await tallyView()).errors.some((e: { ref: string }) => e.ref === walkIn.number)).toBe(false);
    expect((await tally.finish(runId)).statusCode).toBe(204);
    expect((await tallyView()).runs[0]).toMatchObject({ id: runId, status: 'Success', records: 3, invoices: 1 });
  });

  it('holds a proforma invoice until its advance is confirmed and logs vouchers it cannot place', async () => {
    const { id, ref, slip } = await packedOrder('Proforma');
    const tally = await connector();
    const runId = await tally.run();
    const v = voucher({ ref }, { total: 179698 });
    const unnumbered = voucher({ ref: '' });
    expect((await tally.post('invoices', runId, [v, voucher({ ref: 'ORD-999999' }), unnumbered])).json()).toEqual({
      accepted: 0,
      failed: 3,
    });
    const early = {
      guid: `rcpt-${Date.now()}`,
      number: `R-${Date.now()}`,
      date: today,
      party: 'Sri Lakshmi Textiles',
      method: 'UPI',
      ref: 'UPI/0',
      bills: [{ number: v.number, amount: 1000 }],
      cancelled: false,
    };
    expect((await tally.post('receipts', runId, [early])).json()).toEqual({ accepted: 0, failed: 1 });
    await tally.finish(runId);
    const view = await tallyView();
    expect(view.runs[0]).toMatchObject({ id: runId, status: 'Partial' });
    const held = view.errors.find((e: { ref: string }) => e.ref === v.number);
    expect(held).toMatchObject({ kind: 'invoice', resolved: false, invoice: { orderId: id, total: 179698 } });
    expect(held.message).toContain('waiting for its advance');
    expect(view.errors.some((e: { message: string }) => e.message.startsWith('No order ORD-999999'))).toBe(true);
    expect(view.errors.find((e: { ref: string }) => e.ref === unnumbered.number).message).toContain(
      'carries no order number',
    );
    expect(view.errors.find((e: { ref: string }) => e.ref === early.number).message).toContain(
      `settles ${v.number}, which the platform doesn't have yet`,
    );

    const packed = await detail(id);
    const raised = (
      await request('POST', `/v1/orders/${id}/proforma`, { version: packed.version, slipId: slip.id }, admin)
    ).json();
    await request(
      'POST',
      `/v1/orders/${id}/advance`,
      { version: raised.version, method: 'UPI', ref: 'UPI/1', amount: 179699, notes: '' },
      admin,
    );
    const retried = (await request('POST', `/v1/tally/errors/${held.id}/retry`, undefined, admin)).json();
    expect(retried.errors.find((e: { id: string }) => e.id === held.id)).toMatchObject({
      resolved: true,
      resolution: 'Retried',
    });
    expect((await detail(id)).status).toBe('Invoice Generated');
    expect(await invoiceOf(id)).toMatchObject({ paid: 179698, payStatus: 'Fully Paid' });
  });

  it('records receipts as payments without doubling one the office typed in', async () => {
    const order = await packedOrder();
    const tally = await connector();
    const runId = await tally.run();
    const bill = voucher(order);
    await tally.post('invoices', runId, [bill]);
    const invoice = `/v1/invoices/${(await detail(order.id)).documents[0].id}`;
    const book = async () => (await request('GET', invoice, undefined, admin)).json();
    const receipt = {
      guid: `rcpt-${Date.now()}`,
      number: `R-${Date.now()}`,
      date: today,
      party: 'Sri Lakshmi Textiles',
      method: 'NEFT',
      ref: 'NEFT/HDFC/1',
      bills: [{ number: bill.number, amount: 100000 }],
      cancelled: false,
    };
    expect((await tally.post('receipts', runId, [receipt])).json()).toEqual({ accepted: 1, failed: 0 });
    expect(await book()).toMatchObject({ paid: 100000, payStatus: 'Partially Paid' });

    await request(
      'POST',
      `${invoice}/payments`,
      { version: (await book()).version, method: 'UPI', ref: 'UPI/9', amount: 1000, notes: '' },
      admin,
    );
    await tally.post('receipts', runId, [
      {
        ...receipt,
        guid: `${receipt.guid}-2`,
        number: `${receipt.number}-2`,
        method: 'UPI',
        ref: 'UPI/9',
        bills: [{ number: bill.number, amount: 1000 }],
      },
    ]);
    expect(await book()).toMatchObject({ paid: 101000, payments: [expect.anything(), expect.anything()] });

    await tally.post('receipts', runId, [{ ...receipt, bills: [{ number: bill.number, amount: 120000 }] }]);
    expect((await book()).paid).toBe(121000);
    const over = {
      ...receipt,
      guid: `${receipt.guid}-3`,
      number: `${receipt.number}-3`,
      bills: [{ number: bill.number, amount: 999999 }],
    };
    expect((await tally.post('receipts', runId, [over])).json()).toEqual({ accepted: 0, failed: 1 });
    const offPlatform = {
      ...receipt,
      guid: `${receipt.guid}-4`,
      number: `${receipt.number}-4`,
      bills: [{ number: `INV-X${Date.now()}`, amount: 5000 }],
    };
    expect((await tally.post('receipts', runId, [offPlatform])).json()).toEqual({ accepted: 1, failed: 0 });
    expect((await book()).paid).toBe(121000);
    await tally.post('receipts', runId, [{ ...receipt, cancelled: true }]);
    expect(await book()).toMatchObject({ paid: 1000, payStatus: 'Partially Paid' });
    await tally.finish(runId);
  });

  it('merges an invoice typed in from its PDF when Tally sends it', async () => {
    const order = await packedOrder();
    const number = `INV-M${Date.now()}`;
    const manual = {
      orderId: order.id,
      number,
      date: today,
      subtotal: 177800,
      discount: 5334,
      taxable: 172466,
      cgst: 8345,
      sgst: 8345,
      total: 189156,
      transport: '',
      bookedTo: 'Erode',
      lr: '',
      pdfPath: null,
      errorId: null,
    };
    expect((await request('POST', '/v1/tally/invoices', manual, sales)).statusCode).toBe(403);
    expect((await request('POST', '/v1/tally/invoices', manual, admin)).statusCode).toBe(201);
    expect(await detail(order.id)).toMatchObject({
      status: 'Invoice Generated',
      documents: [{ source: 'manual_pdf', ref: number }],
    });

    const tally = await connector();
    const runId = await tally.run();
    expect((await tally.post('invoices', runId, [voucher(order, { number })])).json()).toEqual({
      accepted: 1,
      failed: 0,
    });
    await tally.finish(runId);
    expect((await detail(order.id)).documents).toEqual([expect.objectContaining({ source: 'tally', ref: number })]);
    expect((await request('POST', '/v1/tally/invoices', manual, admin)).json().detail).toBe(
      `${number} is already in from Tally`,
    );
  });

  it('queues Sync now for the connector and follows the run it starts', async () => {
    const tally = await connector();
    const { commandId } = (await request('POST', '/v1/tally/sync', undefined, admin)).json();
    expect((await request('POST', '/v1/tally/sync', undefined, admin)).json().commandId).toBe(commandId);
    const state = async () => (await request('GET', `/v1/tally/commands/${commandId}`, undefined, admin)).json();
    expect(await state()).toEqual({ state: 'queued', run: null });

    const loaded = [
      {
        name: 'Centuary Processing Mills',
        guid: '',
        formalName: '',
        mailingName: '',
        address: [],
        state: '',
        pin: '',
        gstin: '',
      },
    ];
    const beat = () =>
      request(
        'POST',
        '/v1/connector/tally/heartbeat',
        { version: '1.1.0', tallyReachable: true, companies: loaded },
        tally.headers,
      );
    expect((await beat()).json()).toMatchObject({
      autoSync: true,
      intervalMinutes: 30,
      companies: [
        {
          id: DEFAULT_COMPANY_ID,
          commandId,
          pending: expect.any(Number),
          since: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        },
      ],
    });
    expect((await beat()).json().companies[0].commandId).toBeNull();
    const runId = await tally.run('Full sync', commandId);
    await request(
      'PUT',
      `/v1/connector/tally/runs/${runId}`,
      { step: 'Pulling GST invoices for packed orders…', pct: 40 },
      tally.headers,
    );
    expect(await state()).toMatchObject({ state: 'running', run: { pct: 40, trigger: 'manual' } });
    expect(await tallyView()).toMatchObject({
      online: true,
      tallyReachable: true,
      company: 'Centuary Processing Mills',
      loaded: true,
      running: { id: runId },
    });
    await tally.finish(runId);
    expect(await state()).toMatchObject({ state: 'done', run: { status: 'Success' } });
  });

  it("sets stock from Tally's closing quantity against each product's benchmark", async () => {
    const [before] = (
      await adminDb.query(
        `select stock_qty, stock_status, stock_manual, benchmark from app.products where short_no = 'CP-40-PRM'`,
      )
    ).rows;
    const tally = await connector();
    const runId = await tally.run('Stock Items');
    const stock = async (closing: number) => {
      const items = [
        { names: ['Premium Cotton Poplin 40s', 'CP-40-PRM'], closing },
        { names: ['Yarn 40s'], closing: 5 },
      ];
      expect((await request('POST', '/v1/connector/tally/stock', { runId, items }, tally.headers)).json()).toEqual({
        accepted: 1,
        failed: 0,
      });
      return (await adminDb.query(`select stock_status, stock_manual from app.products where short_no = 'CP-40-PRM'`))
        .rows[0];
    };
    expect(await stock(0)).toEqual({ stock_status: 'out', stock_manual: false });
    expect(await stock(before.benchmark + 100)).toMatchObject({ stock_status: 'in' });
    if (before.benchmark > 1) expect(await stock(before.benchmark - 1)).toMatchObject({ stock_status: 'low' });
    await tally.finish(runId);
    await adminDb.query(
      `update app.products set stock_qty = $1, stock_status = $2, stock_manual = $3 where short_no = 'CP-40-PRM'`,
      [before.stock_qty, before.stock_status, before.stock_manual],
    );
  });
  it("imports the years of Sales Orders, invoices and payments a company's books already hold", async () => {
    const stamp = Date.now();
    const [base] = (
      await adminDb.query('select coalesce(max(number), 0) + 500 as n from app.orders where company_id = $1', [
        DEFAULT_COMPANY_ID,
      ])
    ).rows;
    // The mill restarts its Order No. each April: 900/24-25 and 900/26-27 are two orders, not one twice.
    const plain = base.n;
    const tally = await connector();
    const runId = await tally.run('Full sync');
    const salesOrder = (over: object) => ({
      guid: `so-${stamp}`,
      number: '1',
      date: '2026-04-20',
      party: 'Sri Lakshmi Textiles',
      orderRef: '',
      orderNo: '',
      total: 0,
      lines: [],
      ...over,
    });
    const older = salesOrder({
      guid: `so-old-${stamp}`,
      number: `${plain}/24-25`,
      date: '2024-08-15',
      orderNo: `${plain}/24-25`,
      orderRef: `${plain}/24-25`,
      total: 104500,
      discount: 10000,
      cgst: 4500,
      sgst: 4500,
      narration: 'raised in Tally',
      lines: [{ item: 'Premium Cotton Poplin 40s', qty: 1000, unit: 'Mtr', rate: 100, amount: 100000 }],
    });
    const newer = salesOrder({
      guid: `so-new-${stamp}`,
      number: `${plain}/26-27`,
      orderNo: `${plain}/26-27`,
      orderRef: `${plain}/26-27`,
      total: 50000,
      lines: [{ item: 'Premium Cotton Poplin 40s', qty: 500, unit: 'Mtr', rate: 100, amount: 50000 }],
    });
    expect((await tally.post('sales-orders', runId, [older, newer])).json()).toEqual({ accepted: 2, failed: 0 });
    const imported = async (guid: string) =>
      (
        await adminDb.query(
          'select id, number, order_number, status, subtotal::float8 as subtotal, discount::float8 as discount, taxable::float8 as taxable, cgst::float8 as cgst, sgst::float8 as sgst, total::float8 as total from app.orders where tally_so_guid = $1',
          [guid],
        )
      ).rows[0];
    const old = await imported(older.guid);
    const recent = await imported(newer.guid);
    expect([old, recent]).toEqual([expect.anything(), expect.anything()]);
    made.push(old.id, recent.id);
    // Its own tax and discount rows are what the imported order shows; the platform invents none of them.
    expect(old).toMatchObject({
      status: 'Approved',
      subtotal: 100000,
      discount: 10000,
      taxable: 90000,
      cgst: 4500,
      sgst: 4500,
      total: 99000,
    });
    // Tally's own number is what each imported order keeps as its ORD; the platform's request series is untouched,
    // so the second year's plain number — already taken by the first order — gets its own next ORD instead.
    expect(old.order_number).toBe(plain);
    expect(recent.order_number).not.toBe(plain);
    expect(recent.number).not.toBe(plain);

    const bill = (ref: string, over: object = {}) =>
      voucher(
        { ref },
        {
          number: `INV-H${stamp}${ref}`,
          date: '2024-09-02',
          subtotal: 100000,
          discount: 10000,
          taxable: 90000,
          cgst: 4500,
          sgst: 4500,
          total: 99000,
          ...over,
        },
      );
    const of = async (id: string) =>
      (
        await adminDb.query(
          'select order_id, number, total::float8 as total, lr from app.invoices where order_id = $1',
          [id],
        )
      ).rows;
    const oldBill = bill(`${plain}/24-25`);
    // An order read out of Tally's books was packed and billed there: no platform packing slip holds its invoice back.
    expect((await tally.post('invoices', runId, [oldBill])).json()).toEqual({ accepted: 1, failed: 0 });
    expect((await detail(old.id)).status).toBe('Invoice Generated');
    expect(await of(old.id)).toEqual([
      { order_id: old.id, number: `INV-H${stamp}${plain}/24-25`, total: 99000, lr: '' },
    ]);
    expect((await tally.post('invoices', runId, [{ ...oldBill, lr: 'TN-LR-900' }])).json()).toEqual({
      accepted: 1,
      failed: 0,
    });
    expect((await detail(old.id)).status).toBe('Closed');

    // The other year's bill of the same plain number goes to its own order, not to the older one.
    expect(
      (
        await tally.post('invoices', runId, [
          bill(`${plain}/26-27`, {
            date: '2026-05-06',
            subtotal: 50000,
            discount: 0,
            taxable: 50000,
            cgst: 0,
            sgst: 0,
            total: 50000,
          }),
        ])
      ).json(),
    ).toEqual({
      accepted: 1,
      failed: 0,
    });
    expect(await of(recent.id)).toHaveLength(1);
    expect(await of(old.id)).toHaveLength(1);

    const paid = {
      guid: `rcpt-${stamp}`,
      number: `R-H${stamp}`,
      date: '2024-09-20',
      party: 'Sri Lakshmi Textiles',
      method: 'NEFT',
      ref: 'NEFT/HDFC/9',
      bills: [{ number: `INV-H${stamp}${plain}/24-25`, amount: 99000 }],
      cancelled: false,
    };
    expect((await tally.post('receipts', runId, [paid])).json()).toEqual({ accepted: 1, failed: 0 });

    // A bill older than anything the platform holds an order for, naming no order, is a sale made in Tally alone: it
    // becomes an order of Tally's books with its invoice, so the party's outstanding on the platform matches Tally's.
    const offBooks = bill('12/19-20', { date: '2019-04-05' });
    expect((await tally.post('invoices', runId, [offBooks])).json()).toEqual({ accepted: 1, failed: 0 });
    const booked = (
      await adminDb.query(
        'select o.placed_by, o.status from app.invoices i join app.orders o on o.id = i.order_id where i.number = $1',
        [offBooks.number],
      )
    ).rows;
    expect(booked).toEqual([{ placed_by: `Tally (${offBooks.party})`, status: 'Invoice Generated' }]);
    // Read again, it stays on that order rather than making another.
    expect((await tally.post('invoices', runId, [offBooks])).json()).toEqual({ accepted: 1, failed: 0 });
    expect(
      (await adminDb.query('select count(*)::int as n from app.invoices where number = $1', [offBooks.number])).rows[0]
        .n,
    ).toBe(1);
    await tally.finish(runId);
    const view = await request('GET', '/v1/tally', undefined, admin).then((r) => r.json());
    expect(view.errors.some((e: { ref: string }) => e.ref === offBooks.number)).toBe(false);
    expect(
      (await adminDb.query('select paid::float8 as paid, pay_status from app.invoices where order_id = $1', [old.id]))
        .rows[0],
    ).toEqual({ paid: 99000, pay_status: 'Closed' });

    // A receipt deleted in Tally comes off its invoice once Tally's list for that day of the books no longer names it.
    const check = await tally.run('Full sync');
    const day = '2024-09-20';
    const others = (
      await adminDb.query(
        `select distinct p.tally_voucher_guid as guid from app.payments p join app.invoices i on i.id = p.invoice_id
          where i.company_id = $1 and p.tally_voucher_guid is not null and p.tally_voucher_guid <> $2 and p.received_at >= $3::date - interval '1 day' and p.received_at < $3::date + interval '1 day'`,
        [DEFAULT_COMPANY_ID, paid.guid, day],
      )
    ).rows.map((row: { guid: string }) => row.guid);
    const present = async (guids: string[]) =>
      (
        await request(
          'POST',
          '/v1/connector/tally/present',
          { runId: check, kind: 'receipt', from: day, to: day, guids },
          tally.headers,
        )
      ).json();
    const owed = async () =>
      (await adminDb.query('select paid::float8 as paid, pay_status from app.invoices where order_id = $1', [old.id]))
        .rows[0];
    // A list naming nothing is a Tally that answered oddly: nothing is removed, and the office is told.
    expect(await present([])).toEqual({ accepted: 0, failed: 1 });
    expect(await owed()).toEqual({ paid: 99000, pay_status: 'Closed' });
    expect(await present([...others, paid.guid])).toEqual({ accepted: 0, failed: 0 });
    expect(await present(others.length ? others : ['some-other-receipt'])).toEqual({ accepted: 1, failed: 0 });
    expect(await owed()).toEqual({ paid: 0, pay_status: 'Pending Payment' });
    await tally.finish(check);
  });
});

describe('companies', () => {
  const today = new Date().toISOString().slice(0, 10);
  let weavingId: string;
  const inWeaving = (headers: Headers) => ({ ...headers, [COMPANY_HEADER]: weavingId });
  const cart = async (headers: Headers) =>
    (await request('GET', '/v1/cart', undefined, headers)).json().lines as { productId: string }[];

  beforeAll(async () => {
    weavingId = (await adminDb.query(`select id from app.companies where tally_name = 'Centuary Weaving Mills'`))
      .rows[0].id;
  });

  it("files a customer's cart as one order per company, each seen only in its own company", async () => {
    await request('POST', '/v1/cart/lines', line('CP-40-PRM', 500), customer);
    await request('POST', '/v1/cart/lines', line('WV-SH-90', 300), customer);
    await request('PUT', '/v1/cart/checkout', checkout(), customer);
    const placed = await place(customer);
    expect(placed.statusCode).toBe(201);
    const [also] = placed.json().also;
    made.push(also.id);
    expect(placed.json().also).toHaveLength(1);
    expect((await detail(placed.json().id)).lines.map((l: { shortNo: string }) => l.shortNo)).toEqual(['CP-40-PRM']);
    const woven = (await request('GET', `/v1/orders/${also.id}`, undefined, inWeaving(admin))).json();
    expect(woven).toMatchObject({ ref: also.ref, totals: { total: also.total }, lines: [{ shortNo: 'WV-SH-90' }] });
    expect((await request('GET', `/v1/orders/${also.id}`, undefined, admin)).statusCode).toBe(404);
    const mine = (await request('GET', '/v1/me/orders', undefined, customer))
      .json()
      .items.map((o: { id: string }) => o.id);
    expect(mine).toEqual(expect.arrayContaining([placed.json().id, also.id]));
    expect(await cart(customer)).toEqual([]);
  });

  it("keeps an agent's cart and parties to the company they work in", async () => {
    await request('POST', '/v1/cart/lines', line('RY-140', 100), agent);
    expect((await request('POST', '/v1/cart/lines', line('WV-SH-90', 100), agent)).statusCode).toBe(409);
    const weaving = inWeaving(agent);
    expect(await cart(weaving)).toEqual([]);
    await request('POST', '/v1/cart/lines', line('WV-SH-90', 100), weaving);
    expect((await cart(agent)).map((l) => l.productId)).toEqual([catalogue['RY-140']!.id]);
    expect(
      (await request('GET', '/v1/me/customers', undefined, weaving))
        .json()
        .items.map((c: { loginId: string }) => c.loginId),
    ).toEqual(['CUST-2001', 'CUST-2002']);
    const { rows } = await adminDb.query(
      `select c.id from app.customers c join app.users u on u.id = c.user_id where u.login_id in ('CUST-2001', 'CUST-2003') order by u.login_id`,
    );
    expect((await request('PUT', '/v1/cart/checkout', checkout({ customerId: rows[1].id }), weaving)).statusCode).toBe(
      400,
    );
    await request('PUT', '/v1/cart/checkout', checkout({ customerId: rows[0].id }), weaving);
    const placed = (await place(weaving)).json();
    expect(placed).toMatchObject({ business: 'Sri Lakshmi Textiles', also: [] });
    expect(await cart(weaving)).toEqual([]);
    expect(await cart(agent)).toHaveLength(1);
  });

  it("pulls each company's vouchers apart: numbers repeat safely and receipts settle only their own company", async () => {
    const a = await packedOrder();
    const weaving = inWeaving(admin);
    await request('POST', '/v1/cart/lines', line('WV-SH-90', 300), customer);
    await request('PUT', '/v1/cart/checkout', checkout(), customer);
    const b = (await place(customer)).json();
    await request('POST', `/v1/orders/${b.id}/approve`, { version: 1 }, weaving);
    const bRef = (await request('GET', `/v1/orders/${b.id}`, undefined, weaving)).json().ref as string;
    const slip = await packSlip(b.id, [6], weaving);
    await request('POST', `/v1/packing-slips/${slip.id}/complete`, { version: slip.version }, weaving);

    const tally = await connector();
    const runA = await tally.run();
    const runB = await tally.run('Invoices', null, weavingId);
    expect((await request('GET', '/v1/tally', undefined, admin)).json().running).toMatchObject({ id: runA });
    const misfiled = voucher(a);
    expect((await tally.post('invoices', runB, [misfiled])).json()).toEqual({ accepted: 0, failed: 1 });
    const errors = async (headers: Headers) =>
      (await request('GET', '/v1/tally', undefined, headers)).json().errors as { ref: string; message: string }[];
    expect((await errors(weaving)).find((e) => e.ref === misfiled.number)!.message).toContain(
      `${a.ref} belongs to Centuary Processing Mills, not Centuary Weaving Mills`,
    );
    expect((await errors(admin)).some((e) => e.ref === misfiled.number)).toBe(false);

    const number = `INV-C${Date.now()}`;
    expect((await tally.post('invoices', runB, [voucher({ ref: bRef }, { number })])).json()).toEqual({
      accepted: 1,
      failed: 0,
    });
    expect((await tally.post('invoices', runA, [voucher(a, { number })])).json()).toEqual({ accepted: 1, failed: 0 });
    const receipt = {
      guid: `rcpt-c-${Date.now()}`,
      number: `R-C${Date.now()}`,
      date: today,
      party: 'Sri Lakshmi Textiles',
      method: 'UPI',
      ref: 'UPI/C1',
      bills: [{ number, amount: 1000 }],
      cancelled: false,
    };
    expect((await tally.post('receipts', runB, [receipt])).json()).toEqual({ accepted: 1, failed: 0 });
    await tally.finish(runA);
    await tally.finish(runB);

    expect((await invoiceOf(a.id)).paid).toBe(0);
    const bookB = (await request('GET', `/v1/orders/${b.id}`, undefined, weaving)).json().documents.at(-1).id;
    const invoiceB = (await request('GET', `/v1/invoices/${bookB}`, undefined, weaving)).json();
    expect(invoiceB).toMatchObject({ number, paid: 1000, seller: { name: 'CENTUARY WEAVING MILLS LLP' } });
    expect((await request('GET', `/v1/documents/invoices/${bookB}`, undefined, weaving)).body).toContain(
      'CENTUARY WEAVING MILLS LLP',
    );
    expect((await request('GET', `/v1/documents/invoices/${bookB}`, undefined, admin)).statusCode).toBe(404);
  });

  it('queues platform changes for Tally, folds edits together and keeps what Tally made of them', async () => {
    await adminDb.query('delete from app.tally_outbox where company_id = $1', [weavingId]);
    const weaving = inWeaving(admin);
    const name = `Probe group ${Date.now()}`;
    const group = (await request('POST', '/v1/categories', { name, description: '' }, weaving)).json();
    await request('PUT', `/v1/categories/${group.id}`, { name: `${name} renamed`, description: '' }, weaving);
    expect(
      (await adminDb.query('select kind, ref_id, status from app.tally_outbox where company_id = $1', [weavingId]))
        .rows,
    ).toEqual([{ kind: 'stock_group', ref_id: group.id, status: 'pending' }]);

    const tally = await connector();
    const push = {
      companyId: weavingId,
      direction: 'push',
      type: 'Changes to Tally',
      trigger: 'auto',
      commandId: null,
    };
    const runId = (await request('POST', '/v1/connector/tally/runs', push, tally.headers)).json().id;
    const pick = async () =>
      (await request('POST', '/v1/connector/tally/outbox/pick', { runId, limit: 50 }, tally.headers)).json().items;
    const ack = async (results: object[]) =>
      (await request('POST', '/v1/connector/tally/outbox/ack', { runId, results }, tally.headers)).json();
    const [first] = await pick();
    expect(first).toMatchObject({
      kind: 'stock_group',
      action: 'upsert',
      guid: null,
      stockGroup: { name: `${name} renamed`, parent: '' },
    });
    const done = {
      id: first.id,
      outcome: 'done',
      guid: `guid-${Date.now()}`,
      masterId: 7,
      alterId: 70,
      name: `${name} renamed`,
      number: '',
      message: '',
      ledger: null,
      stockGroup: null,
      stockItem: null,
    };
    expect(await ack([done])).toEqual({ accepted: 1, failed: 0 });
    expect(await ack([done])).toEqual({ accepted: 1, failed: 0 });
    expect(
      (await adminDb.query('select tally_guid, tally_alter_id from app.categories where id = $1', [group.id])).rows[0],
    ).toEqual({ tally_guid: done.guid, tally_alter_id: 70 });

    await request('PUT', `/v1/categories/${group.id}`, { name: `${name} again`, description: '' }, weaving);
    const [again] = await pick();
    expect(again).toMatchObject({ guid: done.guid, tallyName: done.name, stockGroup: { name: `${name} again` } });
    expect(await ack([{ ...done, id: again.id, outcome: 'failed', message: 'Tally said no' }])).toEqual({
      accepted: 0,
      failed: 1,
    });
    await request(
      'POST',
      `/v1/connector/tally/runs/${runId}/finish`,
      { status: 'Success', error: '', cursors: {} },
      tally.headers,
    );
    const refused = (await request('GET', '/v1/tally', undefined, weaving))
      .json()
      .errors.find((e: { ref: string }) => e.ref === `${name} again`);
    expect(refused).toMatchObject({ kind: 'stock_group', message: 'Tally said no', resolved: false });
    expect((await request('POST', `/v1/tally/errors/${refused.id}/retry`, undefined, weaving)).statusCode).toBe(200);
    expect((await adminDb.query('select status from app.tally_outbox where id = $1', [again.id])).rows[0].status).toBe(
      'pending',
    );
    await adminDb.query('delete from app.tally_outbox where company_id = $1', [weavingId]);
    await adminDb.query('delete from app.categories where id = $1', [group.id]);
  });

  it("takes Tally's masters: parties by GUID or GSTIN, unknown ones staged, stock items by alias, new ones switched off", async () => {
    const stamp = Date.now();
    const tally = await connector();
    const runId = await tally.run('Masters', null, weavingId);
    const post = async (kind: string, body: object) =>
      (await request('POST', `/v1/connector/tally/${kind}`, { runId, ...body }, tally.headers)).json();
    const [lakshmi] = (
      await adminDb.query(
        `select c.id from app.customers c join app.users u on u.id = c.user_id where u.login_id = 'CUST-2001'`,
      )
    ).rows;
    const party = (over: object) => ({
      guid: `led-${stamp}`,
      masterId: 1,
      alterId: 10,
      name: 'Sri Lakshmi Textiles',
      mailingName: 'Sri Lakshmi Textiles',
      address: ['12/4 Brough Road', 'Erode – 638001'],
      state: 'Tamil Nadu',
      pin: '638001',
      gstin: '33AABFS1429B1Z5',
      contact: '',
      mobile: '',
      email: '',
      ...over,
    });
    const walkIn = `Walk-in ${stamp}`;
    const partyGroup = `Probe party group ${stamp}`;
    expect(
      await post('ledgers', {
        ledgers: [
          party({ group: partyGroup }),
          party({ guid: `led2-${stamp}`, name: walkIn, gstin: '', group: partyGroup }),
        ],
      }),
    ).toEqual({
      accepted: 2,
      failed: 0,
    });
    const assignment = async () =>
      (
        await adminDb.query(
          'select tally_guid, tally_alter_id, tally_ledger_group from app.customer_companies where customer_id = $1 and company_id = $2',
          [lakshmi.id, weavingId],
        )
      ).rows[0];
    expect(await assignment()).toEqual({
      tally_guid: `led-${stamp}`,
      tally_alter_id: 10,
      tally_ledger_group: partyGroup,
    });
    const staged = (await request('GET', `/v1/tally/parties?companyId=${weavingId}`, undefined, admin)).json().items;
    expect(staged.map((p: { name: string }) => p.name)).toContain(walkIn);
    expect(staged.find((p: { name: string }) => p.name === walkIn)).toMatchObject({ tallyLedgerGroup: partyGroup });

    const [queued] = (
      await adminDb.query(
        `insert into app.tally_outbox (company_id, kind, ref_id, action, payload) values ($1, 'ledger', $2, 'upsert', '{}') returning id`,
        [weavingId, lakshmi.id],
      )
    ).rows;
    expect(await post('ledgers', { ledgers: [party({ alterId: 11 })] })).toEqual({ accepted: 1, failed: 0 });
    expect(
      (await adminDb.query('select status, result from app.tally_outbox where id = $1', [queued.id])).rows[0],
    ).toEqual({ status: 'done', result: 'Superseded by Tally' });
    const errors = (await request('GET', '/v1/tally', undefined, inWeaving(admin))).json().errors;
    expect(errors.find((e: { kind: string }) => e.kind === 'conflict')).toMatchObject({
      ref: 'Sri Lakshmi Textiles',
      resolved: false,
    });

    const group = `Probe Tally group ${stamp}`;
    expect(
      await post('stock-groups', {
        groups: [{ guid: `grp-${stamp}`, masterId: 3, alterId: 30, name: group, parent: '' }],
      }),
    ).toEqual({ accepted: 1, failed: 0 });
    const item = { masterId: 2, alterId: 20, partNo: '', unit: 'Mtr', gstRate: 5, description: '' };
    const items = [
      { ...item, guid: `item-${stamp}`, name: 'Double Bed Sheeting 90"', aliases: ['WV-SH-90'], group: 'Sheeting' },
      {
        ...item,
        guid: `item2-${stamp}`,
        name: `Yarn probe ${stamp}`,
        aliases: [],
        partNo: `YP-${stamp}`,
        sortNo: 'S-9',
        width: '91',
        group,
        unit: 'Kgs',
        gstRate: 12,
      },
    ];
    expect(await post('stock-items', { items })).toEqual({ accepted: 2, failed: 0 });
    // Tally's Sort No. and Dimension reach the product; the Part No. the accountant typed does not stand in for the Sort no.
    const [probe] = (
      await adminDb.query(
        'select sort_no, wth::float as wth from app.products where company_id = $1 and short_no = $2',
        [weavingId, `YP-${stamp}`],
      )
    ).rows;
    expect(probe).toEqual({ sort_no: 'S-9', wth: 91 });
    // The same AlterID read again lands when it carries a field the platform has only now started asking for.
    expect(
      await post('stock-items', { items: [{ ...items[1], sortNo: '', fields: { 'UDF:SORTNO': '00042' } }] }),
    ).toEqual({ accepted: 1, failed: 0 });
    const [reread] = (
      await adminDb.query(
        'select sort_no, wth::float as wth from app.products where company_id = $1 and short_no = $2',
        [weavingId, `YP-${stamp}`],
      )
    ).rows;
    expect(reread).toEqual({ sort_no: '00042', wth: 91 });
    const products = (
      await adminDb.query(
        `select p.short_no, p.tally_guid, p.active, p.unit, p.gst_rate::float as gst_rate, c.name as category from app.products p left join app.categories c on c.id = p.category_id where p.company_id = $1 and p.short_no in ('WV-SH-90', $2) order by p.short_no`,
        [weavingId, `YP-${stamp}`],
      )
    ).rows;
    expect(products).toEqual([
      {
        short_no: 'WV-SH-90',
        tally_guid: `item-${stamp}`,
        active: true,
        unit: 'Meters',
        gst_rate: 5,
        category: 'Sheeting',
      },
      {
        short_no: `YP-${stamp}`,
        tally_guid: `item2-${stamp}`,
        active: false,
        unit: 'Kgs',
        gst_rate: 12,
        category: group,
      },
    ]);
    await tally.finish(runId);

    await adminDb.query('delete from app.products where short_no = $1', [`YP-${stamp}`]);
    await adminDb.query('delete from app.categories where name = $1', [group]);
    await adminDb.query('delete from app.tally_parties where company_id = $1', [weavingId]);
    await adminDb.query('delete from app.tally_outbox where company_id = $1', [weavingId]);
    await adminDb.query(
      `update app.products set tally_guid = null, tally_name = null, tally_master_id = null, tally_alter_id = null, tally_synced_at = null where short_no = 'WV-SH-90'`,
    );
    await adminDb.query(
      'update app.customer_companies set tally_guid = null, tally_ledger_name = $3, tally_master_id = null, tally_alter_id = null, tally_synced_at = null, tally_ledger_group = $4 where customer_id = $1 and company_id = $2',
      [lakshmi.id, weavingId, 'Sri Lakshmi Textiles', ''],
    );
  });

  it('sweeps a company switched on before its whole book was read, then reads from its cursor again', async () => {
    const [{ tally_name: name }] = (
      await adminDb.query('select tally_name from app.companies where id = $1', [DEFAULT_COMPANY_ID])
    ).rows;
    const [before] = (await adminDb.query('select cursors from app.companies where id = $1', [DEFAULT_COMPANY_ID]))
      .rows;
    const cursors = { [`${name}:sales@2`]: 42, [`${name}:receipt@2`]: 7, [`${name}:ledger`]: 3 };
    await adminDb.query('update app.companies set history_synced_at = null, cursors = $2 where id = $1', [
      DEFAULT_COMPANY_ID,
      JSON.stringify(cursors),
    ]);
    const tally = await connector();
    const report = { name, guid: '', formalName: name, mailingName: '', address: [], state: '', pin: '', gstin: '' };
    const beat = async () =>
      (
        await request(
          'POST',
          '/v1/connector/tally/heartbeat',
          { version: '1.2.24', tallyReachable: true, companies: [report] },
          tally.headers,
        )
      ).json().companies[0];

    // The connector is told nothing has been read yet, so its pull starts at the first day of the books for parties, groups,
    // categories, Sales Orders, invoices and payments, under the keys the connector reads them by; items are swept too,
    // because this company was last read under an older list of item fields.
    expect((await beat()).cursors).toEqual({
      [`${name}:ledger`]: 3,
      [`${name}:ledger@3`]: 0,
      [`${name}:stockgroup`]: 0,
      [`${name}:stockcategory`]: 0,
      [`${name}:sales_order@4`]: 0,
      [`${name}:sales@2`]: 0,
      [`${name}:receipt@2`]: 0,
      [`${name}:stockitem`]: 0,
    });

    const runId = await tally.run('Full sync');
    await request(
      'POST',
      `/v1/connector/tally/runs/${runId}/finish`,
      { status: 'Success', error: '', cursors: { [`${name}:sales@2`]: 99 } },
      tally.headers,
    );
    const [after] = (
      await adminDb.query('select cursors, history_synced_at from app.companies where id = $1', [DEFAULT_COMPANY_ID])
    ).rows;
    // The whole book has been read, so the sweep stops and the cursors Tally reported stand.
    expect(after.history_synced_at).toBeTruthy();
    expect(after.cursors).toMatchObject({ [`${name}:sales@2`]: 99, [`${name}:receipt@2`]: 7 });
    // The item field list the pull read with is stamped beside the cursors, so the item sweep does not happen again.
    expect(after.cursors.itemread).toBeGreaterThan(0);
    expect((await beat()).cursors).toEqual({ ...after.cursors, [`${name}:ledger@3`]: 0 });

    // Left unswept, so the demo company's next real sync still brings its old books across.
    await adminDb.query('update app.companies set history_synced_at = null, cursors = $2 where id = $1', [
      DEFAULT_COMPANY_ID,
      JSON.stringify(before.cursors),
    ]);
  });

  it("asks for a company's whole book to be read again, queuing nothing for Tally", async () => {
    await adminDb.query('update app.companies set history_synced_at = now() where id = $1', [DEFAULT_COMPANY_ID]);
    expect((await request('POST', `/v1/companies/${DEFAULT_COMPANY_ID}/history`, undefined, sales)).statusCode).toBe(
      403,
    );
    const outbox = async () =>
      (await adminDb.query('select count(*)::int as n from app.tally_outbox')).rows[0].n as number;
    const queued = await outbox();
    const view = await request('POST', `/v1/companies/${DEFAULT_COMPANY_ID}/history`, undefined, admin);
    expect(view.statusCode).toBe(200);
    expect(view.json()).toMatchObject({ id: DEFAULT_COMPANY_ID, historySyncedAt: null });
    // The connector only reads: no change is waiting to be written into Tally.
    expect(await outbox()).toBe(queued);
  });

  it('learns companies from the connector and syncs only those switched on', async () => {
    const tally = await connector();
    const probe = `Probe Company ${Date.now()}`;
    const report = (name: string) => ({
      name,
      guid: '',
      formalName: name,
      mailingName: '',
      address: [],
      state: 'Tamil Nadu',
      pin: '',
      gstin: '',
    });
    const beat = await request(
      'POST',
      '/v1/connector/tally/heartbeat',
      {
        version: '1.1.0',
        tallyReachable: true,
        companies: ['Centuary Processing Mills', 'Centuary Weaving Mills', probe].map(report),
      },
      tally.headers,
    );
    expect(beat.json().companies.map((c: { tallyName: string }) => c.tallyName)).toEqual([
      'Centuary Processing Mills',
      'Centuary Weaving Mills',
    ]);
    const found = (await request('GET', '/v1/companies', undefined, admin))
      .json()
      .items.find((c: { tallyName: string }) => c.tallyName === probe);
    expect(found).toMatchObject({ enabled: false, loaded: true, snapshot: { formalName: probe, state: 'Tamil Nadu' } });
    const run = await request(
      'POST',
      '/v1/connector/tally/runs',
      { companyId: found.id, direction: 'pull', type: 'Invoices', trigger: 'auto', commandId: null },
      tally.headers,
    );
    expect(run.statusCode).toBe(409);
    // A company the connector introduces starts isolated with no auto-linked agents.
    const linked = await adminDb.query('select count(*)::int as n from app.agent_companies where company_id = $1', [found.id]);
    expect(linked.rows[0].n).toBe(0);
    await adminDb.query('delete from app.companies where id = $1', [found.id]);
  });
});

describe('tally hand-off', () => {
  const pushRun = async (tally: Awaited<ReturnType<typeof connector>>) =>
    (
      await request(
        'POST',
        '/v1/connector/tally/runs',
        {
          companyId: DEFAULT_COMPANY_ID,
          direction: 'push',
          type: 'Changes to Tally',
          trigger: 'auto',
          commandId: null,
        },
        tally.headers,
      )
    ).json().id as string;
  const pick = async (tally: Awaited<ReturnType<typeof connector>>, runId: string) =>
    (await request('POST', '/v1/connector/tally/outbox/pick', { runId, limit: 200 }, tally.headers)).json().items as {
      id: string;
      kind: string;
      ref: string;
      salesOrder: Record<string, unknown> | null;
      receipt: Record<string, unknown> | null;
      stockCategory: Record<string, unknown> | null;
      stockItem: Record<string, unknown> | null;
    }[];
  const ack = async (tally: Awaited<ReturnType<typeof connector>>, runId: string, results: object[]) =>
    (await request('POST', '/v1/connector/tally/outbox/ack', { runId, results }, tally.headers)).json();
  const done = (id: string, over: object = {}) => ({
    id,
    outcome: 'done',
    guid: `guid-${Date.now()}-${randomInt(0, 1_000_000)}`,
    masterId: 9,
    alterId: 90,
    name: '',
    number: '',
    message: '',
    ledger: null,
    stockGroup: null,
    stockItem: null,
    ...over,
  });

  const placeOrder = async (patch: object) => {
    await request('POST', '/v1/cart/lines', line('CP-40-PRM', 500), customer);
    await request('POST', '/v1/cart/lines', line('ST-PV', 600), customer);
    await request('PUT', '/v1/cart/checkout', checkout(patch), customer);
    const placed = (await place(customer)).json() as { id: string; ref: string; total: number };
    return placed;
  };

  it('sends an approved order to Tally with its dispatch details and a narration of the fulfilment details and discount', async () => {
    const placed = await placeOrder({
      transport: "Customer's own transporter",
      deliveryPlace: 'Godown, 7 Mill Road, Salem',
      remarks: 'Deliver after 10am',
    });
    // Nothing is sent, or even queued, before the order is approved.
    expect(await detail(placed.id)).toMatchObject({ deliveryPlace: 'Godown, 7 Mill Road, Salem', tally: null });
    expect(
      (
        await adminDb.query(
          `select count(*)::int as n from app.tally_outbox where kind = 'sales_order' and ref_id = $1`,
          [placed.id],
        )
      ).rows[0].n,
    ).toBe(0);

    await request('POST', `/v1/orders/${placed.id}/approve`, { version: 1 }, admin);
    // Approval moves the request into the ORD series, and that is the number Tally is sent.
    const ref = await ordRef(placed.id);
    expect(ref).not.toBe(placed.ref);
    expect((await detail(placed.id)).tally).toMatchObject({
      state: 'queued',
      voucherNo: '',
      orderNo: ref,
      transporterName: "Customer's own transporter",
      deliveryPlace: 'Godown, 7 Mill Road, Salem',
      lineAgentName: 'Ramesh Kumar',
    });

    const tally = await connector();
    const runId = await pushRun(tally);
    const sent = (await pick(tally, runId)).find((i) => i.kind === 'sales_order' && i.ref === ref)!;
    expect(sent.salesOrder).toMatchObject({
      ref,
      transporter: "Customer's own transporter",
      deliveryPlace: 'Godown, 7 Mill Road, Salem',
      agent: 'Ramesh Kumar',
      narration:
        "Delivery: Ready Delivery | Transport: Customer's own transporter | Customer remarks: Deliver after 10am",
    });

    // Tally numbers the Sales Order; the platform keeps its number next to the ORD number.
    expect(await ack(tally, runId, [done(sent.id, { name: ref, number: '14/26-27' })])).toEqual({
      accepted: 1,
      failed: 0,
    });
    expect((await detail(placed.id)).tally).toMatchObject({ state: 'in_tally', voucherNo: '14/26-27', orderNo: ref });
    await request(
      'POST',
      `/v1/connector/tally/runs/${runId}/finish`,
      { status: 'Success', error: '', cursors: {} },
      tally.headers,
    );
  });

  it("takes an Order No. renumbered in Tally onto the order's own number, beside the voucher number", async () => {
    const placed = await placeOrder({});
    await request('POST', `/v1/orders/${placed.id}/approve`, { version: 1 }, admin);
    const ref = await ordRef(placed.id);
    const tally = await connector();
    const runId = await pushRun(tally);
    const sent = (await pick(tally, runId)).find((i) => i.kind === 'sales_order' && i.ref === ref)!;
    const guid = `guid-order-no-${Date.now()}`;
    expect(await ack(tally, runId, [done(sent.id, { guid, name: ref, number: '31/26-27' })])).toEqual({
      accepted: 1,
      failed: 0,
    });
    await request(
      'POST',
      `/v1/connector/tally/runs/${runId}/finish`,
      { status: 'Success', error: '', cursors: {} },
      tally.headers,
    );
    expect((await detail(placed.id)).tally).toMatchObject({ voucherNo: '31/26-27', orderNo: ref });

    // The office renumbers the voucher's Order No. in Tally; the order's number and reference follow it.
    const pull = await tally.run();
    const orderNo = '900/26-27';
    const renumbered = {
      guid,
      number: '31/26-27',
      date: new Date().toISOString().slice(0, 10),
      orderRef: orderNo,
      orderNo,
      party: 'Sri Lakshmi Textiles',
      transporter: '',
      deliveryPlace: '',
      agent: '',
      total: placed.total,
      narration: '',
      lines: [],
      cancelled: false,
    };
    expect((await tally.post('sales-orders', pull, [renumbered])).json()).toEqual({ accepted: 1, failed: 0 });
    await tally.finish(pull);
    const after = await detail(placed.id);
    expect(after).toMatchObject({ ref: orderNo, tally: { voucherNo: '31/26-27', orderNo } });
  });

  it("takes the party's own address when no delivery place was typed, and leaves a pickup or no-preference transporter blank", async () => {
    const placed = await placeOrder({ transport: 'Customer pickup at mill' });
    await request('POST', `/v1/orders/${placed.id}/approve`, { version: 1 }, admin);
    const ref = await ordRef(placed.id);
    const tally = await connector();
    const runId = await pushRun(tally);
    const so = (await pick(tally, runId)).find((i) => i.kind === 'sales_order' && i.ref === ref)!.salesOrder!;
    expect(so).toMatchObject({ transporter: '', deliveryPlace: '12/4 Brough Road, Erode – 638001' });
    expect(so.narration).toContain('Transport: Customer pickup at mill');
    await request(
      'POST',
      `/v1/connector/tally/runs/${runId}/finish`,
      { status: 'Success', error: '', cursors: {} },
      tally.headers,
    );
  });

  it('lets the office type a delivery place when placing for a party, with no colour needed', async () => {
    const options = (await request('GET', '/v1/orders/new', undefined, admin)).json();
    const product = options.products.find((p: { shortNo: string }) => p.shortNo === 'CP-40-PRM');
    expect(product).not.toHaveProperty('colors');
    const party = options.customers.find((c: { business: string }) => c.business === 'Sri Lakshmi Textiles');
    const res = await request(
      'POST',
      '/v1/orders',
      {
        salespersonId: options.salespersons[0].id,
        customerId: party.id,
        agentId: null,
        lines: [{ productId: product.id, tan: 4, cutPiece: 30 }],
        payMode: 'Normal',
        deliveryMode: 'Ready Delivery',
        deliveryDate: null,
        transport: 'KPN Travels, Erode',
        deliveryPlace: 'Salem depot',
        remarks: '',
      },
      { ...admin, 'idempotency-key': crypto.randomUUID() },
    );
    expect(res.statusCode).toBe(201);
    made.push(res.json().id);
    expect(await detail(res.json().id)).toMatchObject({
      deliveryPlace: 'Salem depot',
      transport: 'KPN Travels, Erode',
      lines: [{ color: null, size: null, gsm: null, qty: 120 }],
    });
  });

  it('answers a retried office placement with its first order, notifying the office once', async () => {
    const options = (await request('GET', '/v1/orders/new', undefined, admin)).json();
    const product = options.products.find((p: { shortNo: string }) => p.shortNo === 'CP-40-PRM');
    const party = options.customers.find((c: { business: string }) => c.business === 'Sri Lakshmi Textiles');
    const body = {
      salespersonId: options.salespersons[0].id,
      customerId: party.id,
      agentId: null,
      lines: [{ productId: product.id, tan: 2, cutPiece: 30 }],
      payMode: 'Normal',
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      transport: '',
      deliveryPlace: '',
      remarks: '',
    };
    const key = { ...admin, 'idempotency-key': crypto.randomUUID() };
    const first = await request('POST', '/v1/orders', body, key);
    expect(first.statusCode).toBe(201);
    made.push(first.json().id);
    const {
      rows: [seq],
    } = await adminDb.query(`select last_value from app.order_seq`);
    const retry = await request('POST', '/v1/orders', body, key);
    expect(retry.json()).toMatchObject({ id: first.json().id, ref: first.json().ref });
    // The retry neither inserts again nor takes another order number.
    expect((await adminDb.query(`select last_value from app.order_seq`)).rows[0].last_value).toBe(seq.last_value);
    const link = `/orders/${first.json().id}`;
    const { rows } = await adminDb.query(`select title from app.notifications where link = $1`, [link]);
    expect(rows).toEqual([{ title: 'New Order Placed' }]);
    const list = (await request('GET', '/v1/notifications', undefined, admin)).json();
    expect(list.items.find((n: { link: string }) => n.link === link)).toMatchObject({
      title: 'New Order Placed',
      read: false,
    });
    await adminDb.query(`delete from app.notifications where link = $1`, [link]);
  });

  it('writes a payment recorded in the app to Tally as a receipt against its invoice, and never twice', async () => {
    const order = await packedOrder();
    const tally = await connector();
    const pull = await tally.run();
    await tally.post('invoices', pull, [voucher(order)]);
    await tally.finish(pull);
    const invoiceId = (await detail(order.id)).documents[0].id;
    const number = (await request('GET', `/v1/invoices/${invoiceId}`, undefined, admin)).json().number;
    const pay = (version: number, method: string, ref: string, amount: number) =>
      request('POST', `/v1/invoices/${invoiceId}/payments`, { version, method, ref, amount, notes: '' }, admin);
    const upi = (await pay(1, 'UPI', 'UPI/774102239', 50000)).json();
    await pay(upi.version, 'Cash', 'CASH-1', 1000);

    const runId = await pushRun(tally);
    const receipts = (await pick(tally, runId)).filter((i) => i.kind === 'receipt');
    expect(receipts.map((r) => r.receipt)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ref: 'UPI/774102239',
          party: 'Sri Lakshmi Textiles',
          ledger: 'Bank',
          amount: 50000,
          invoice: number,
        }),
        expect.objectContaining({ ref: 'CASH-1', ledger: 'Cash', amount: 1000, invoice: number }),
      ]),
    );
    const sent = receipts.find((r) => r.ref === 'UPI/774102239')!;
    expect(await ack(tally, runId, [done(sent.id, { name: sent.ref, number: 'R-77' })])).toEqual({
      accepted: 1,
      failed: 0,
    });
    // The receipt Tally sends back later carries that GUID, so it links to the payment instead of adding another.
    const guid = (
      await adminDb.query(
        `select tally_voucher_guid from app.payments where invoice_id = $1 and ref = 'UPI/774102239'`,
        [invoiceId],
      )
    ).rows[0].tally_voucher_guid;
    expect(guid).toBeTruthy();
    await request(
      'POST',
      `/v1/connector/tally/runs/${runId}/finish`,
      { status: 'Success', error: '', cursors: {} },
      tally.headers,
    );
  });

  it('keeps the ledgers Tally reported and reads its stock categories as masters a rename can follow', async () => {
    const stamp = Date.now();
    const poplin = `Poplin ${stamp}`;
    const voile = `Voile ${stamp}`;
    const poplinGuid = `CZ-CATEGORY-${stamp}-1`;
    const voileGuid = `CZ-CATEGORY-${stamp}-2`;
    const master = (guid: string, name: string, alterId: number) => ({ guid, masterId: 900, alterId, name });
    const tally = await connector();
    const runId = await tally.run();
    const lists = {
      runId,
      salesLedgers: ['Intra State Sales', 'Inter State Sales', 'Intra State Sales', ' '],
      bankLedgers: ['HDFC Bank', 'Cash'],
    };
    expect((await request('POST', '/v1/connector/tally/lists', lists, tally.headers)).statusCode).toBe(204);
    const mine = (await request('GET', '/v1/companies', undefined, admin))
      .json()
      .items.find((c: { id: string }) => c.id === DEFAULT_COMPANY_ID);
    expect(mine.tallyLists).toMatchObject({
      salesLedgers: ['Inter State Sales', 'Intra State Sales'],
      bankLedgers: ['Cash', 'HDFC Bank'],
    });
    expect(mine.tallyLists.fetchedAt).not.toBeNull();
    expect(mine.tallyLedgers).toMatchObject({ bank: 'Bank', cash: 'Cash' });

    // A category is a master of its own now, so the product form offers what Tally's books hold instead of a name list snapshotted per pull.
    const posted = await request(
      'POST',
      '/v1/connector/tally/stock-categories',
      { runId, categories: [master(poplinGuid, poplin, 1), master(voileGuid, voile, 2)] },
      tally.headers,
    );
    expect(posted.json()).toMatchObject({ accepted: 2, failed: 0 });
    const listed = async () =>
      (await request('GET', '/v1/products/tally-lists', undefined, admin)).json().stockCategories as string[];
    expect(await listed()).toEqual(expect.arrayContaining([poplin, voile]));

    const product = (
      await request(
        'POST',
        '/v1/products',
        {
          name: `Category ${stamp}`,
          shortNo: `CT-${stamp}`,
          categoryId: null,
          wth: 2.4,
          unit: 'Meters',
          price: 90,
          gstRate: 5,
          benchmark: 100,
          stockStatus: 'in',
          active: false,
          description: '',
          imagePath: null,
          imagePaths: [],
          tallyCategory: poplin,
        },
        admin,
      )
    ).json();
    // Tally renames it: the master takes the new name, and the product filed under the old one follows it there.
    const renamed = `${poplin} X`;
    expect(
      (
        await request(
          'POST',
          '/v1/connector/tally/stock-categories',
          { runId, categories: [master(poplinGuid, renamed, 3)] },
          tally.headers,
        )
      ).json(),
    ).toMatchObject({ accepted: 1, failed: 0 });
    expect((await request('GET', `/v1/products/${product.id}`, undefined, admin)).json()).toMatchObject({
      tallyCategory: renamed,
    });
    expect(await listed()).toEqual(expect.arrayContaining([renamed, voile]));
    expect(await listed()).not.toContain(poplin);

    await tally.finish(runId);
    await adminDb.query('delete from app.products where id = $1', [product.id]);
    await adminDb.query('delete from app.stock_categories where company_id = $1 and tally_guid = any($2)', [
      DEFAULT_COMPANY_ID,
      [poplinGuid, voileGuid],
    ]);
  });

  it('keeps the ledger group each party is filed under and lets the office filter its customers and agents by it', async () => {
    const stamp = Date.now();
    const partyName = `Probe party ${stamp}`;
    const groupName = `Probe party group ${stamp}`;
    const guid = `CZ-PARTY-${stamp}`;
    const tally = await connector();
    const runId = await tally.run();
    // The party's own Dispatch Details sit in its ledger's Mailing Details, beside the address.
    const deliveryPlace = 'Delivery Location';
    const transportName = 'Kataria Transport Compnay';
    const ledger = (over: object = {}) => ({
      guid,
      masterId: 1,
      alterId: 10,
      name: partyName,
      group: groupName,
      mailingName: partyName,
      address: ['7 Probe Street', 'Coimbatore – 641001'],
      state: 'Tamil Nadu',
      pin: '641001',
      gstin: '',
      contact: '',
      mobile: '',
      email: '',
      deliveryPlace,
      transportName,
      mailing: { DELIVERYPLACE: deliveryPlace, TRANSPORTNAME: transportName },
      ...over,
    });
    const post = async (ledgers: object[]) =>
      (await request('POST', '/v1/connector/tally/ledgers', { runId, ledgers }, tally.headers)).json();
    expect(await post([ledger()])).toEqual({ accepted: 1, failed: 0 });

    const [made] = (
      await adminDb.query(
        'select c.id, c.user_id from app.customers c join app.users u on u.id = c.user_id where c.business = $1',
        [partyName],
      )
    ).rows;
    expect(made).toBeTruthy();
    const groupHeld = async () =>
      (
        await adminDb.query(
          'select tally_ledger_group from app.customer_companies where customer_id = $1 and company_id = $2',
          [made.id, DEFAULT_COMPANY_ID],
        )
      ).rows[0].tally_ledger_group;
    const mailingHeld = async () =>
      (
        await adminDb.query(
          'select tally_delivery_place, tally_transport_name from app.customer_companies where customer_id = $1 and company_id = $2',
          [made.id, DEFAULT_COMPANY_ID],
        )
      ).rows[0];
    const mailingStaged = async () =>
      (
        await adminDb.query('select mailing_details from app.tally_parties where company_id = $1 and tally_guid = $2', [
          DEFAULT_COMPANY_ID,
          guid,
        ])
      ).rows[0]?.mailing_details;
    expect(await groupHeld()).toBe(groupName);
    expect(await mailingHeld()).toEqual({ tally_delivery_place: deliveryPlace, tally_transport_name: transportName });
    // Every Mailing Details field is kept by its own tag, so a build spelling these two differently can still be read.
    expect(await mailingStaged()).toEqual({ DELIVERYPLACE: deliveryPlace, TRANSPORTNAME: transportName });
    // The office sees the party's own two fields in the list, on its profile and on the order screen.
    const listed = (
      await request('GET', `/v1/customers?tallyLedgerGroup=${encodeURIComponent(groupName)}`, undefined, admin)
    )
      .json()
      .items.find((c: { id: string }) => c.id === made.id);
    expect(listed).toMatchObject({ deliveryPlace, transportName });
    expect((await request('GET', `/v1/customers/${made.id}`, undefined, admin)).json()).toMatchObject({
      deliveryPlace,
      transportName,
    });
    const forOrder = (await request('GET', '/v1/orders/new', undefined, admin))
      .json()
      .customers.find((c: { id: string }) => c.id === made.id);
    expect(forOrder).toMatchObject({ deliveryPlace, transportName });
    expect(
      (await request('GET', `/v1/customers?tallyLedgerGroup=${encodeURIComponent(groupName)}`, undefined, admin))
        .json()
        .items.map((c: { business: string }) => c.business),
    ).toContain(partyName);
    const notGroup = encodeURIComponent(`not ${groupName}`);
    expect(
      (
        await request(
          'GET',
          `/v1/customers?tallyLedgerGroup=${notGroup}`,
          undefined,
          admin,
        )
      ).json().items,
    ).toHaveLength(0);
    expect((await request('GET', '/v1/customers/options', undefined, admin)).json().tallyLedgerGroups).toContain(
      groupName,
    );

    // A party read before the platform kept groups or these two mailing fields takes them even from an older AlterID, or the
    // office never sees them; a later read that carries neither must leave what is held alone.
    await adminDb.query(
      'update app.customer_companies set tally_ledger_group = $3, tally_delivery_place = $3, tally_transport_name = $3 where customer_id = $1 and company_id = $2',
      [made.id, DEFAULT_COMPANY_ID, ''],
    );
    expect(await post([ledger({ alterId: 5 })])).toEqual({ accepted: 1, failed: 0 });
    expect(await groupHeld()).toBe(groupName);
    expect(await mailingHeld()).toMatchObject({
      tally_delivery_place: deliveryPlace,
      tally_transport_name: transportName,
    });
    // An older connector sends neither field at all; JSON drops the undefined keys, so the connector sees them absent.
    const withoutDispatch = ledger({
      alterId: 20,
      deliveryPlace: undefined,
      transportName: undefined,
      mailing: undefined,
    });
    expect(await post([withoutDispatch])).toEqual({ accepted: 1, failed: 0 });
    expect(await mailingHeld()).toMatchObject({
      tally_delivery_place: deliveryPlace,
      tally_transport_name: transportName,
    });

    // An agent is found through the customers it handles, so moving this party under an agent puts the agent in that group too.
    const agent = (await request('GET', '/v1/agents/options', undefined, admin)).json().items[0] as
      { id: string; name: string } | undefined;
    if (agent) {
      expect((await request('PUT', `/v1/customers/${made.id}/agent`, { agentId: agent.id }, admin)).statusCode).toBe(
        200,
      );
      const agentsInGroup = (
        await request('GET', `/v1/agents?tallyLedgerGroup=${encodeURIComponent(groupName)}`, undefined, admin)
      ).json().items;
      expect(agentsInGroup.map((a: { id: string }) => a.id)).toContain(agent.id);
      expect((await request('GET', '/v1/agents/options', undefined, admin)).json().tallyLedgerGroups).toContain(
        groupName,
      );

      // The agent's own ledger carries its Delivery Place and Transport Name too, and its profile shows both.
      expect(
        await post([
          ledger({
            guid: `CZ-AGENT-${stamp}`,
            name: agent.name,
            // Left blank so the party-group checks above are not disturbed by this ledger.
            group: '',
            alterId: 30,
            deliveryPlace: 'Agent depot',
            transportName: 'Agent Transport',
            mailing: { DELIVERYPLACE: 'Agent depot', TRANSPORTNAME: 'Agent Transport' },
          }),
        ]),
      ).toEqual({ accepted: 1, failed: 0 });
      expect((await request('GET', `/v1/agents/${agent.id}`, undefined, admin)).json()).toMatchObject({
        deliveryPlace: 'Agent depot',
        transportName: 'Agent Transport',
      });
      await adminDb.query(
        'update app.agent_companies set tally_delivery_place = $2, tally_transport_name = $3 where agent_id = $1 and company_id = $4',
        [agent.id, '', '', DEFAULT_COMPANY_ID],
      );
    }
    await tally.finish(runId);

    await adminDb.query('delete from app.customer_companies where customer_id = $1', [made.id]);
    await adminDb.query('delete from app.tally_parties where company_id = $1 and tally_guid = $2', [
      DEFAULT_COMPANY_ID,
      guid,
    ]);
    await adminDb.query('delete from app.customers where id = $1', [made.id]);
    await adminDb.query('delete from app.users where id = $1', [made.user_id]);
  });

  it("keeps a product's Sort no., Tally category and batch switch, and sends them to Tally without the Short number", async () => {
    const stamp = Date.now();
    const base = {
      name: `Probe ${stamp}`,
      shortNo: `PR-${stamp}`,
      categoryId: null,
      wth: 2.4,
      unit: 'Meters',
      price: 90,
      gstRate: 5,
      benchmark: 100,
      stockStatus: 'in',
      active: false,
      description: '',
      imagePath: null,
      imagePaths: [],
    };
    // The form carries the Batch switch only; the batch name stays whatever Tally holds.
    const made1 = (
      await request(
        'POST',
        '/v1/products',
        { ...base, batchEnabled: false, sortNo: 'S-17', tallyCategory: 'Poplin' },
        admin,
      )
    ).json();
    expect(made1).toMatchObject({
      batchEnabled: false,
      batch: '',
      sortNo: 'S-17',
      tallyCategory: 'Poplin',
      tallyName: null,
    });
    // The form no longer edits variants: saving without them keeps what the product has.
    await adminDb.query('update app.products set colors = $2, sizes = $3, gsm = $4, batch = $5 where id = $1', [
      made1.id,
      ['White'],
      ['44"'],
      [95],
      'Primary Batch',
    ]);
    const saved = (
      await request(
        'PUT',
        `/v1/products/${made1.id}`,
        { ...base, batchEnabled: true, sortNo: 'S-18', tallyCategory: 'Voile' },
        admin,
      )
    ).json();
    expect(saved).toMatchObject({
      batchEnabled: true,
      batch: 'Primary Batch',
      sortNo: 'S-18',
      colors: ['White'],
      sizes: ['44"'],
      gsm: [95],
    });

    const tally = await connector();
    const runId = await pushRun(tally);
    const item = (await pick(tally, runId)).find(
      (i) => i.kind === 'stock_item' && i.stockItem && (i.stockItem as { name: string }).name === `Probe ${stamp}`,
    )!;
    expect(item.stockItem).toMatchObject({
      alias: '',
      partNo: '',
      sortNo: 'S-18',
      width: '2.4',
      category: 'Voile',
      batchEnabled: true,
    });
    expect(JSON.stringify(item.stockItem)).not.toContain(`PR-${stamp}`);
    await request(
      'POST',
      `/v1/connector/tally/runs/${runId}/finish`,
      { status: 'Success', error: '', cursors: {} },
      tally.headers,
    );

    // Switching Batch off on its own is a change Tally must hear about, so the item is queued again.
    const off = (
      await request(
        'PUT',
        `/v1/products/${made1.id}`,
        { ...base, batchEnabled: false, sortNo: 'S-18', tallyCategory: 'Voile' },
        admin,
      )
    ).json();
    expect(off).toMatchObject({ batchEnabled: false, batch: 'Primary Batch' });
    const switchRun = await pushRun(tally);
    const switched = (await pick(tally, switchRun)).find(
      (i) => i.kind === 'stock_item' && i.stockItem && (i.stockItem as { name: string }).name === `Probe ${stamp}`,
    )!;
    expect(switched.stockItem).toMatchObject({ batchEnabled: false });
    await request(
      'POST',
      `/v1/connector/tally/runs/${switchRun}/finish`,
      { status: 'Success', error: '', cursors: {} },
      tally.headers,
    );
    await adminDb.query('delete from app.tally_outbox where ref_id = $1', [made1.id]);
    await adminDb.query('delete from app.products where id = $1', [made1.id]);
  });

  it("writes a Tally stock category the office adds, then a rename of it, with Tally's own identity kept", async () => {
    const stamp = Date.now();
    const name = `Checks ${stamp}`;
    const made = await request('POST', '/v1/stock-categories', { name }, admin);
    expect(made.statusCode).toBe(201);
    expect(made.json()).toMatchObject({ name, productCount: 0 });
    const category = made.json();
    // Two categories the office adds cannot share a name, which Tally would refuse anyway.
    expect((await request('POST', '/v1/stock-categories', { name }, admin)).statusCode).toBe(409);

    const tally = await connector();
    const runId = await pushRun(tally);
    const sent = (await pick(tally, runId)).find((i) => i.kind === 'stock_category' && i.ref === name)!;
    expect(sent.stockCategory).toEqual({ name });
    const guid = `cat-${stamp}`;
    expect(await ack(tally, runId, [done(sent.id, { guid, name })])).toEqual({ accepted: 1, failed: 0 });
    await request(
      'POST',
      `/v1/connector/tally/runs/${runId}/finish`,
      { status: 'Success', error: '', cursors: {} },
      tally.headers,
    );
    expect(
      (await adminDb.query('select tally_guid, tally_name from app.stock_categories where id = $1', [category.id]))
        .rows[0],
    ).toEqual({ tally_guid: guid, tally_name: name });

    // A rename made here reaches Tally as an alter of that same master.
    const renamed = `Checks renamed ${stamp}`;
    expect((await request('PUT', `/v1/stock-categories/${category.id}`, { name: renamed }, admin)).statusCode).toBe(
      200,
    );
    const next = await pushRun(tally);
    const again = (await pick(tally, next)).find((i) => i.kind === 'stock_category' && i.ref === renamed)!;
    expect(again).toMatchObject({ action: 'upsert', guid, stockCategory: { name: renamed } });
    await request(
      'POST',
      `/v1/connector/tally/runs/${next}/finish`,
      { status: 'Success', error: '', cursors: {} },
      tally.headers,
    );
    await request(
      'POST',
      `/v1/connector/tally/runs/${runId}/finish`,
      { status: 'Success', error: '', cursors: {} },
      tally.headers,
    );

    await adminDb.query('delete from app.tally_outbox where ref_id = $1', [category.id]);
    await adminDb.query('delete from app.stock_categories where id = $1', [category.id]);
  });

  it("prints the order's fulfilment details and discounts as the invoice narration", async () => {
    const placed = await placeOrder({ transport: 'KPN Travels, Erode', remarks: 'Pack in 2 rolls' });
    await request('POST', `/v1/orders/${placed.id}/approve`, { version: 1 }, admin);
    const slip = await packSlip(placed.id, [10, 12]);
    await request('POST', `/v1/packing-slips/${slip.id}/complete`, { version: slip.version }, admin);
    const tally = await connector();
    const runId = await tally.run();
    await tally.post('invoices', runId, [voucher({ ref: await ordRef(placed.id) })]);
    await tally.finish(runId);
    const invoice = await invoiceOf(placed.id);
    expect(invoice.narration).toBe(
      'Delivery: Ready Delivery | Transport: KPN Travels, Erode | Customer remarks: Pack in 2 rolls | Volume discount (3%)',
    );
    const printed = await request('GET', `/v1/documents/invoices/${invoice.id}`, undefined, admin);
    expect(printed.body).toContain('Narration :');
    expect(printed.body).toContain('KPN Travels, Erode | Customer remarks: Pack in 2 rolls');
  });

  it('mirrors Tally Tax Invoice (IRN/QR, e-Way Bill, Bale/PCS/HSN, ledgerRows) and Tally PROFORMA Optional vouchers end-to-end', async () => {
    const placed = await packedOrder('Proforma');
    const tally = await connector();
    const runId = await tally.run();

    const pfNum = `PF-${Date.now()}`;
    const pfRes = await tally.post('invoices', runId, [
      voucher(placed, {
        number: pfNum,
        voucherType: 'PROFORMA',
        isProforma: true,
        orderDate: '2026-10-13',
        deliveryNote: 'DN-819',
        deliveryNoteDate: '2026-10-17',
        baleNo: '819,820',
        agentName: 'D.D',
        roundOff: -0.21,
        subtotal: 90152.13,
        discount: 4299.56,
        taxable: 85852.57,
        cgst: 0,
        sgst: 0,
        igst: 4292.64,
        total: 90145,
        lines: [
          { item: 'Sweth Hans / Sadvisri / 112', qty: 146.5, unit: 'Mtrs', rate: 119.75, amount: 17543.38, bale: '820', pieces: '5', hsn: '520811' },
        ],
        ledgerRows: [
          { label: 'Deepavali Special Offer : Less', pct: 0, amount: -1595, kind: 'discount' },
          { label: 'Cash Discount : LESS', pct: -3, amount: -2704.56, kind: 'discount' },
          { label: 'IGST Output', pct: 0, amount: 4292.64, kind: 'tax' },
          { label: 'Round Off +/-', pct: 0, amount: -0.21, kind: 'roundOff' },
        ],
      }),
    ]);
    expect(pfRes.json()).toEqual({ accepted: 1, failed: 0 });

    const packed = await detail(placed.id);
    const raised = (await request('POST', `/v1/orders/${placed.id}/proforma`, { version: packed.version, slipId: placed.slip.id }, admin)).json();
    const advRes = await request(
      'POST',
      `/v1/orders/${placed.id}/advance`,
      { version: raised.version, method: 'NEFT', ref: 'NEFT/819', amount: 90145, notes: '' },
      admin,
    );
    expect(advRes.statusCode).toBe(200);

    const invRes = await tally.post('invoices', runId, [
      voucher(placed, {
        eWayBillNo: '522115777153',
        dispatchDocNo: 'LR-817',
        deliveryNote: '225/26-27',
        deliveryNoteDate: '2026-12-02',
        baleNo: '1048',
        agentName: 'Shree Shyam Textile Agencies -Bareilly',
        paymentTerms: 'WITH IN 45 DAYS',
        irn: '850121ab779ae127a8157f88ec9465292299dc5030e6ed1f8d7790983a692469',
        ackNo: '152628104263831',
        ackDate: '2026-12-02',
        qrCode: 'eyJhbGciOiJSUzI1NiJ9.tally-qr-payload',
        roundOff: -0.32,
        subtotal: 32832.69,
        discount: 0,
        taxable: 32832.69,
        cgst: 0,
        sgst: 0,
        igst: 1641.63,
        total: 34474,
        lines: [{ item: 'Tejas (155)', qty: 219.25, unit: 'Mtrs', rate: 149.75, amount: 32832.69, bale: '1048', pieces: '10', hsn: '530911' }],
        ledgerRows: [
          { label: 'IGST Output', pct: 0, amount: 1641.63, kind: 'tax' },
          { label: 'Round Off +/-', pct: 0, amount: -0.32, kind: 'roundOff' },
        ],
      }),
    ]);
    expect(invRes.json()).toEqual({ accepted: 1, failed: 0 });
    await tally.finish(runId);

    const inv = await invoiceOf(placed.id);
    expect(inv).toMatchObject({
      irn: '850121ab779ae127a8157f88ec9465292299dc5030e6ed1f8d7790983a692469',
      ackNo: '152628104263831',
      eWayBillNo: '522115777153',
      paymentTerms: 'WITH IN 45 DAYS',
    });
    expect(inv.lines).toHaveLength(1);
    expect(inv.lines[0]).toMatchObject({ desc: 'Tejas (155)', bale: '1048', pieces: '10', hsn: '530911', metres: 219.25 });
    expect(inv.figures.roundOff).toBe(-0.32);

    const invDoc = await request('GET', `/v1/documents/invoices/${inv.id}`, undefined, admin);
    expect(invDoc.statusCode).toBe(200);
    expect(invDoc.body).toContain('e-Invoice');
    expect(invDoc.body).toContain('<svg');
    expect(invDoc.body).toContain('522115777153');
    expect(invDoc.body).toContain('PAYMENT TERM : WITH IN 45 DAYS');
    expect(invDoc.body).toContain('SUBJECT TO ERODE JURISDICTION');

    const myInv = await request('GET', `/v1/me/invoices/${inv.id}`, undefined, customer);
    expect(myInv.statusCode).toBe(200);
    expect(myInv.json()).toMatchObject({
      irn: '850121ab779ae127a8157f88ec9465292299dc5030e6ed1f8d7790983a692469',
      eWayBillNo: '522115777153',
      baleNo: '1048',
    });

    const pfPage = (await request('GET', '/v1/invoices/proformas', undefined, admin)).json();
    const matchedPf = pfPage.items.find((p: { tallyNumber?: string }) => p.tallyNumber === pfNum);
    expect(matchedPf).toBeTruthy();
    expect(matchedPf.source).toBe('tally');

    const pfDetail = (await request('GET', `/v1/invoices/proformas/${placed.id}`, undefined, admin)).json();
    expect(pfDetail.tallyNumber).toBe(pfNum);
    expect(pfDetail.figures.ledgerRows).toHaveLength(4);

    const pfDoc = await request('GET', `/v1/documents/orders/${placed.id}/proforma?proformaId=${matchedPf.id}`, undefined, admin);
    expect(pfDoc.statusCode).toBe(200);
    expect(pfDoc.body).toContain('PROFORMA INVOICE');
    expect(pfDoc.body).toContain('Deepavali Special Offer : Less');
    expect(pfDoc.body).toContain('Cash Discount : LESS');
    expect(pfDoc.body).toContain('SUBJECT TO ERODE JURISDICTION');
  });

  it('converts Normal <-> Proforma via PUT /v1/orders/:id/lines, queues Tally upsert, and blocks conversion after Proforma Invoice is raised', async () => {
    const order = await placeDocumentedOrder('Normal');
    const approved = (await request('POST', `/v1/orders/${order.id}/approve`, { version: 1 }, admin)).json();
    expect(approved.payMode).toBe('Normal');

    const linesPayload = (detail: { version: number; cutLength: number | null; lines: { id: string; qty: number; price: number }[] }, payMode: 'Normal' | 'Proforma') => ({
      version: detail.version,
      cutLength: detail.cutLength,
      payMode,
      lines: detail.lines.map((l) => ({ id: l.id, qty: l.qty, price: l.price })),
    });

    // Normal -> Proforma
    const toProforma = await request('PUT', `/v1/orders/${order.id}/lines`, linesPayload(approved, 'Proforma'), admin);
    expect(toProforma.statusCode).toBe(200);
    expect(toProforma.json().payMode).toBe('Proforma');
    const outboxAfterConvert = await adminDb.query(
      `select action, status from app.tally_outbox where kind = 'sales_order' and ref_id = $1 order by created_at desc limit 1`,
      [order.id],
    );
    expect(outboxAfterConvert.rows[0]).toMatchObject({ action: 'upsert', status: 'pending' });

    // Proforma -> Normal while still Approved
    const backToNormal = await request('PUT', `/v1/orders/${order.id}/lines`, linesPayload(toProforma.json(), 'Normal'), admin);
    expect(backToNormal.statusCode).toBe(200);
    expect(backToNormal.json().payMode).toBe('Normal');

    // Convert back to Proforma, pack, raise Proforma Invoice, then verify conversion is blocked
    const reProforma = await request('PUT', `/v1/orders/${order.id}/lines`, linesPayload(backToNormal.json(), 'Proforma'), admin);
    expect(reProforma.statusCode).toBe(200);
    const slip = await packSlip(order.id, [10, 12]);
    await request('POST', `/v1/packing-slips/${slip.id}/complete`, { version: slip.version }, admin);
    const packed = await detail(order.id);
    const pfRaised = await request('POST', `/v1/orders/${order.id}/proforma`, { version: packed.version, slipId: slip.id }, admin);
    expect(pfRaised.statusCode).toBe(200);
    const blocked = await request('PUT', `/v1/orders/${order.id}/lines`, linesPayload(pfRaised.json(), 'Normal'), admin);
    expect(blocked.statusCode).toBe(409);
  });

  it('enforces 80% manual close eligibility only when Dispatched, blocks 79.99%, and auto-closes at 100% on dispatch', async () => {
    const packExactMetres = async (orderId: string, metres: number) => {
      const {
        ref: _,
        serialNo: __,
        order: ___,
        ...draft
      } = (await request('GET', `/v1/packing-slips/new?orderId=${orderId}`, undefined, admin)).json();
      const qualities = draft.qualities.map((q: object, i: number) => ({
        ...q,
        pieces: i === 0 ? [{ sortNo: '', metres }] : [],
      }));
      const created = await request('POST', '/v1/packing-slips', { ...draft, orderId, qualities }, admin);
      expect(created.statusCode).toBe(201);
      const slip = created.json();
      const completed = await request('POST', `/v1/packing-slips/${slip.id}/complete`, { version: slip.version }, admin);
      expect(completed.statusCode).toBe(200);
      return completed.json();
    };

    const tally = await connector();

    // 1. Exactly 80% (80 / 100 m): blocked in Invoice Generated, allowed in Dispatched, retains fullyPacked: false
    await request('PUT', '/v1/cart/checkout', checkout({ payMode: 'Normal' }), customer);
    await request('POST', '/v1/cart/lines', line('CP-40-PRM', 100), customer);
    const order80 = (await place(customer)).json();
    await request('POST', `/v1/orders/${order80.id}/approve`, { version: 1 }, admin);
    await packExactMetres(order80.id, 80);

    const ref80 = await ordRef(order80.id);
    const run80 = await tally.run();
    await tally.post('invoices', run80, [voucher({ ref: ref80 })]);
    await tally.finish(run80);

    const invGen80 = await detail(order80.id);
    expect(invGen80).toMatchObject({ status: 'Invoice Generated', packingPct: 80, fullyPacked: true, canClose: false });
    expect((await request('POST', `/v1/orders/${order80.id}/close`, { version: invGen80.version }, admin)).statusCode).toBe(409);

    const dispRes80 = await request(
      'POST',
      `/v1/orders/${order80.id}/dispatch`,
      { version: invGen80.version, lr: 'LR-CLOSE-80' },
      admin,
    );
    expect(dispRes80.statusCode).toBe(200);
    const disp80 = dispRes80.json();
    expect(disp80).toMatchObject({ status: 'Dispatched', packingPct: 80, fullyPacked: true, canClose: true });

    const closeRes80 = await request('POST', `/v1/orders/${order80.id}/close`, { version: disp80.version }, admin);
    expect(closeRes80.statusCode).toBe(200);
    expect(closeRes80.json()).toMatchObject({ status: 'Closed', packingPct: 80, fullyPacked: true });

    // 2. 79.99% (79.99 / 100 m): never qualifies even when Dispatched
    await request('PUT', '/v1/cart/checkout', checkout({ payMode: 'Normal' }), customer);
    await request('POST', '/v1/cart/lines', line('CP-40-PRM', 100), customer);
    const order7999 = (await place(customer)).json();
    await request('POST', `/v1/orders/${order7999.id}/approve`, { version: 1 }, admin);
    await packExactMetres(order7999.id, 79.99);

    const ref7999 = await ordRef(order7999.id);
    const run7999 = await tally.run();
    await tally.post('invoices', run7999, [voucher({ ref: ref7999 })]);
    await tally.finish(run7999);

    const invGen7999 = await detail(order7999.id);
    const disp7999 = (
      await request('POST', `/v1/orders/${order7999.id}/dispatch`, { version: invGen7999.version, lr: 'LR-NO-CLOSE-79' }, admin)
    ).json();
    expect(disp7999).toMatchObject({ status: 'Dispatched', packingPct: 79, fullyPacked: false, canClose: false });
    expect((await request('POST', `/v1/orders/${order7999.id}/close`, { version: disp7999.version }, admin)).statusCode).toBe(409);

    // 3. 100% (100 / 100 m): cannot manually close before Dispatched, auto-closes to Closed on dispatch
    await request('PUT', '/v1/cart/checkout', checkout({ payMode: 'Normal' }), customer);
    await request('POST', '/v1/cart/lines', line('CP-40-PRM', 100), customer);
    const order100 = (await place(customer)).json();
    await request('POST', `/v1/orders/${order100.id}/approve`, { version: 1 }, admin);
    await packExactMetres(order100.id, 100);

    const packed100 = await detail(order100.id);
    expect(packed100).toMatchObject({ status: 'Packed', packingPct: 100, fullyPacked: true, canClose: false });
    expect((await request('POST', `/v1/orders/${order100.id}/close`, { version: packed100.version }, admin)).statusCode).toBe(409);

    const ref100 = await ordRef(order100.id);
    const run100 = await tally.run();
    await tally.post('invoices', run100, [voucher({ ref: ref100 })]);
    await tally.finish(run100);

    const invGen100 = await detail(order100.id);
    expect(invGen100).toMatchObject({ status: 'Invoice Generated', packingPct: 100, fullyPacked: true, canClose: false });
    expect((await request('POST', `/v1/orders/${order100.id}/close`, { version: invGen100.version }, admin)).statusCode).toBe(409);

    const disp100 = (
      await request('POST', `/v1/orders/${order100.id}/dispatch`, { version: invGen100.version, lr: 'LR-AUTO-100' }, admin)
    ).json();
    expect(disp100).toMatchObject({ status: 'Closed', packingPct: 100, fullyPacked: true });

    // 4. Dispatched order at 80% subsequently reaching 100% auto-closes on packing completion
    await request('PUT', '/v1/cart/checkout', checkout({ payMode: 'Normal' }), customer);
    await request('POST', '/v1/cart/lines', line('CP-40-PRM', 100), customer);
    const orderLate100 = (await place(customer)).json();
    await request('POST', `/v1/orders/${orderLate100.id}/approve`, { version: 1 }, admin);
    await packExactMetres(orderLate100.id, 80);

    // Create remaining 20m slip as Draft before dispatch, then complete it after dispatch
    const draftRes = await request('GET', `/v1/packing-slips/new?orderId=${orderLate100.id}`, undefined, admin);
    const { ref: _r, serialNo: _s, order: _o, ...lateDraft } = draftRes.json();
    const lateSlipRes = await request(
      'POST',
      '/v1/packing-slips',
      {
        ...lateDraft,
        orderId: orderLate100.id,
        qualities: lateDraft.qualities.map((q: object, i: number) => ({
          ...q,
          pieces: i === 0 ? [{ sortNo: '', metres: 20 }] : [],
        })),
      },
      admin,
    );
    expect(lateSlipRes.statusCode).toBe(201);
    const lateSlip = lateSlipRes.json();

    const refLate = await ordRef(orderLate100.id);
    const runLate = await tally.run();
    await tally.post('invoices', runLate, [voucher({ ref: refLate })]);
    await tally.finish(runLate);

    const invGenLate = await detail(orderLate100.id);
    const dispLate = (
      await request('POST', `/v1/orders/${orderLate100.id}/dispatch`, { version: invGenLate.version, lr: 'LR-LATE-100' }, admin)
    ).json();
    expect(dispLate).toMatchObject({ status: 'Dispatched', packingPct: 80, fullyPacked: true, canClose: true });

    const lateComplete = await request('POST', `/v1/packing-slips/${lateSlip.id}/complete`, { version: lateSlip.version }, admin);
    expect(lateComplete.statusCode).toBe(200);
    const afterLatePack = await detail(orderLate100.id);
    expect(afterLatePack).toMatchObject({ status: 'Closed', packingPct: 100, fullyPacked: true });
  });
});
