import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { backfillDeliveryNotesAndSalesIfNeeded } from './sync.ts';
import { TallyClient } from './tally-client.ts';

const CONFIG = {
  tallyUrl: 'http://127.0.0.1:9000',
  apiUrl: 'http://127.0.0.1:3000',
  key: 'test-key',
  orderRef: String.raw`(?:\b\d+\/\d{2}-\d{2}\b|ORD-?\d+)`,
  ledgers: { cgst: 'cgst', sgst: 'sgst', igst: 'igst', discount: 'discount', roundOff: 'round' },
};

test('TallyClient.salesOrder queries Tally by VoucherNumber alongside Reference and BasicOrderRef', async () => {
  let capturedBody = '';
  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      capturedBody = Buffer.concat(chunks).toString('utf8');
      res.writeHead(200, { 'content-type': 'text/xml' });
      res.end(
        '<ENVELOPE><BODY><DATA><COLLECTION>' +
          '<VOUCHER><GUID>so-guid-20</GUID><MASTERID>20</MASTERID><ALTERID>420</ALTERID>' +
          '<VOUCHERNUMBER>20/26-27</VOUCHERNUMBER><DATE>20261105</DATE><PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME></VOUCHER>' +
          '</COLLECTION></DATA></BODY></ENVELOPE>',
      );
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  try {
    const client = new TallyClient(`http://127.0.0.1:${port}`, 'Century Clothing Demo');
    const found = await client.salesOrder('20/26-27', '2026-11-05', 'Agent party');
    assert.ok(found);
    assert.ok(capturedBody.includes('$VoucherNumber = "20/26-27"'));
    assert.ok(capturedBody.includes('$Reference = "20/26-27"'));
    assert.ok(capturedBody.includes('$BasicOrderRef = "20/26-27"'));
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('TallyClient.lookupVoucher matches parent Sales Order voucher type when company uses App Sales Order', async () => {
  let capturedBody = '';
  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      capturedBody = Buffer.concat(chunks).toString('utf8');
      res.writeHead(200, { 'content-type': 'text/xml' });
      res.end(
        '<ENVELOPE><BODY><DATA><COLLECTION>' +
          '<VOUCHER><VOUCHERNUMBER>20/26-27</VOUCHERNUMBER><VOUCHERTYPENAME>Sales Order</VOUCHERTYPENAME>' +
          '<GUID>so-guid-20</GUID><REMOTEID>so-guid-20</REMOTEID><ALTERID>420</ALTERID><AMOUNT>70560</AMOUNT></VOUCHER>' +
          '</COLLECTION></DATA></BODY></ENVELOPE>',
      );
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  try {
    const client = new TallyClient(`http://127.0.0.1:${port}`, 'Century Clothing Demo');
    const result = await client.lookupVoucher('App Sales Order', '20/26-27');
    assert.equal(result.found, true);
    assert.equal(result.voucherNo, '20/26-27');
    assert.ok(capturedBody.includes('$$IsSalesOrder:$VoucherTypeName'));
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('backfill reads ledgers first and sweeps sales_order from 0 without advancing cursor past failed vouchers', async () => {
  const calls: string[] = [];
  let finishedCursors: Record<string, number> = {};

  const fakeApi = {
    startRun: async () => ({ id: 'run-1' }),
    ledgers: async () => {
      calls.push('api.ledgers');
      return { accepted: 0, failed: 0 };
    },
    salesOrders: async (_runId: string, batch: { number: string }[]) => {
      calls.push(`api.salesOrders:${batch.map((b) => b.number).join(',')}`);
      if (batch.some((b) => b.number === '20/26-27')) {
        throw new Error('simulated transient API failure on 20/26-27');
      }
      return { accepted: batch.length, failed: 0 };
    },
    deliveryNotes: async () => ({ accepted: 0, failed: 0 }),
    invoices: async () => ({ accepted: 0, failed: 0 }),
    error: async () => undefined,
    finish: async (_id: string, input: { cursors: Record<string, number> }) => {
      finishedCursors = input.cursors;
    },
  };

  const soNodes = [
    {
      name: 'VOUCHER',
      attrs: {},
      text: '',
      children: [
        { name: 'GUID', attrs: {}, text: 'guid-19', children: [] },
        { name: 'MASTERID', attrs: {}, text: '19', children: [] },
        { name: 'ALTERID', attrs: {}, text: '410', children: [] },
        { name: 'VOUCHERNUMBER', attrs: {}, text: '19/26-27', children: [] },
        { name: 'DATE', attrs: {}, text: '20261104', children: [] },
        { name: 'PARTYLEDGERNAME', attrs: {}, text: 'KVR Garments', children: [] },
      ],
    },
    {
      name: 'VOUCHER',
      attrs: {},
      text: '',
      children: [
        { name: 'GUID', attrs: {}, text: 'guid-20', children: [] },
        { name: 'MASTERID', attrs: {}, text: '20', children: [] },
        { name: 'ALTERID', attrs: {}, text: '420', children: [] },
        { name: 'VOUCHERNUMBER', attrs: {}, text: '20/26-27', children: [] },
        { name: 'DATE', attrs: {}, text: '20261105', children: [] },
        { name: 'PARTYLEDGERNAME', attrs: {}, text: 'Agent party', children: [] },
      ],
    },
  ];

  const fakeTally = {
    reachable: async () => true,
    ledgers: async (afterAlterId: number) => {
      calls.push(`tally.ledgers:${afterAlterId}`);
      return [];
    },
    vouchers: async (kind: string, afterAlterId: number) => {
      calls.push(`tally.vouchers:${kind}:${afterAlterId}`);
      return kind === 'sales_order' ? soNodes : [];
    },
  };

  const outcome = await backfillDeliveryNotesAndSalesIfNeeded(
    fakeApi as never,
    fakeTally as never,
    CONFIG as never,
    {
      id: 'comp-1',
      tallyName: 'Century Clothing Demo',
      cursors: { 'Century Clothing Demo:sales_order@4': 100 },
      since: '2025-04-01',
      pending: 0,
      commandId: null,
      offlineSyncV2: false,
    },
    () => undefined,
  );

  assert.equal(outcome, 'changed');
  assert.ok(calls.indexOf('tally.ledgers:0') < calls.indexOf('tally.vouchers:sales_order:0'));
  assert.ok(calls.includes('tally.vouchers:sales_order:0'));
  // Cursor advances safely to 410 (strictly below failed alterId 420), never skipping past 420.
  assert.equal(finishedCursors['Century Clothing Demo:sales_order@4'], 410);
});
