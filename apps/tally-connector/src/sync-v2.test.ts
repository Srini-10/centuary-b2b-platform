import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildAppSalesOrderCancelXml, buildAppSalesOrderXml, esc, round2, type V2OrderPayload } from './v2-xml.ts';
import { classifyTallyError, runReconciliation, runV2SyncCycle, type MasterCache } from './sync-v2.ts';
import { ApiError } from './api-client.ts';
import { createMockTallyServer, type MockTallyServer } from './mock-tally.ts';
import { TallyClient } from './tally-client.ts';
import { find, parseXml, text } from './xml.ts';

describe('B3: App Sales Order XML Builders', () => {
  const sampleOrder: V2OrderPayload = {
    voucherType: 'App Sales Order',
    voucherNo: 'APP/26-27/D01-1001',
    tallyGuid: '11111111-2222-3333-4444-555555555555',
    date: '2026-11-21',
    party: 'Acme & Sons <Fabrics> "Ltd"',
    address: ['123 Mill Road', 'Coimbatore'],
    state: 'Tamil Nadu',
    pin: '641001',
    gstin: '33AAAAA0000A1Z5',
    narration: 'Order placed via offline tablet & approved',
    transporter: 'Kataria Transporters & Co',
    deliveryPlace: 'Coimbatore Hub',
    agent: 'Super & Agent',
    salesLedger: 'Domestic Sales',
    cgstLedger: 'Output CGST A/C',
    sgstLedger: 'Output SGST A/C',
    cgst: 125,
    sgst: 125,
    igst: 0,
    total: 5250,
    lines: [
      {
        item: 'Poplin 40s & 60s',
        qty: 20,
        unit: 'Mtr',
        rate: 250,
        amount: 5000,
      },
    ],
  };

  it('Builds valid Create XML with App Sales Order voucher type, voucher number, GUID, and XML escaping', () => {
    const xml = buildAppSalesOrderXml(sampleOrder, 'Create');

    // Voucher type & action
    assert.match(xml, /<VOUCHER[^>]*VCHTYPE="App Sales Order"/);
    assert.match(xml, /ACTION="Create"/);
    assert.match(xml, /<VOUCHERTYPENAME>App Sales Order<\/VOUCHERTYPENAME>/);

    // Numbering & GUID
    assert.match(xml, /<VOUCHERNUMBER>APP\/26-27\/D01-1001<\/VOUCHERNUMBER>/);
    assert.match(xml, /<GUID>11111111-2222-3333-4444-555555555555<\/GUID>/);
    assert.match(xml, /<REMOTEID>11111111-2222-3333-4444-555555555555<\/REMOTEID>/);
    assert.match(xml, /<REFERENCE>APP\/26-27\/D01-1001<\/REFERENCE>/);

    // XML escaping
    assert.match(xml, /Acme &amp; Sons &lt;Fabrics&gt; &quot;Ltd&quot;/);
    assert.match(xml, /Kataria Transporters &amp; Co/);
    assert.match(xml, /Poplin 40s &amp; 60s/);

    // Double-entry ledger balance: Party Debit (-5250), Domestic Sales Credit (+5000), CGST (+125), SGST (+125)
    const ledgerAmountRegex = /<(?:LEDGERENTRIES\.LIST|ACCOUNTINGALLOCATIONS\.LIST)>[\s\S]*?<AMOUNT>([^<]+)<\/AMOUNT>[\s\S]*?<\/(?:LEDGERENTRIES\.LIST|ACCOUNTINGALLOCATIONS\.LIST)>/g;
    const amounts = [...xml.matchAll(ledgerAmountRegex)].map((m) => parseFloat(m[1]!));

    assert.ok(amounts.includes(-5250), 'Party debit -5250 should be present');
    assert.ok(amounts.includes(5000), 'Sales allocation +5000 should be present');
    assert.ok(amounts.includes(125), 'CGST +125 should be present');

    const sum = round2(amounts.reduce((a, b) => a + b, 0));
    assert.equal(sum, 0, `Double-entry ledger sum should be exactly 0, got ${sum}`);
  });

  it('Builds valid Alter XML matching by Voucher Number with storedDay date', () => {
    const alterOrder: V2OrderPayload = {
      ...sampleOrder,
      lines: [
        {
          item: 'Poplin 40s & 60s',
          qty: 40,
          unit: 'Mtr',
          rate: 250,
          amount: 10000,
        },
      ],
      cgst: 250,
      sgst: 250,
      total: 10500,
    };

    const xml = buildAppSalesOrderXml(alterOrder, 'Alter');

    assert.match(xml, /ACTION="Alter"/);
    assert.match(xml, /TAGNAME="Voucher Number"/);
    assert.match(xml, /TAGVALUE="APP\/26-27\/D01-1001"/);
    assert.match(xml, /DATE="21-Nov-2026"/);
    assert.match(xml, /<VOUCHERNUMBER>APP\/26-27\/D01-1001<\/VOUCHERNUMBER>/);

    const ledgerAmountRegex = /<(?:LEDGERENTRIES\.LIST|ACCOUNTINGALLOCATIONS\.LIST)>[\s\S]*?<AMOUNT>([^<]+)<\/AMOUNT>[\s\S]*?<\/(?:LEDGERENTRIES\.LIST|ACCOUNTINGALLOCATIONS\.LIST)>/g;
    const amounts = [...xml.matchAll(ledgerAmountRegex)].map((m) => parseFloat(m[1]!));

    assert.ok(amounts.includes(-10500), 'Party debit -10500 should be present');
    assert.ok(amounts.includes(10000), 'Sales allocation +10000 should be present');
    assert.ok(amounts.includes(250), 'CGST +250 should be present');

    const sum = round2(amounts.reduce((a, b) => a + b, 0));
    assert.equal(sum, 0, `Double-entry ledger sum should be exactly 0, got ${sum}`);
  });

  it('Builds valid Cancel XML with ACTION="Cancel" and reason in narration', () => {
    const cancelOrder: V2OrderPayload = {
      ...sampleOrder,
      reason: 'Customer cancelled due to credit limit',
    };

    const xml = buildAppSalesOrderCancelXml(cancelOrder);

    assert.match(xml, /ACTION="Cancel"/);
    assert.match(xml, /<VOUCHERTYPENAME>App Sales Order<\/VOUCHERTYPENAME>/);
    assert.match(xml, /<VOUCHERNUMBER>APP\/26-27\/D01-1001<\/VOUCHERNUMBER>/);
    assert.match(xml, /<GUID>11111111-2222-3333-4444-555555555555<\/GUID>/);
    assert.match(xml, /Customer cancelled due to credit limit/);
  });
});

describe('B3.1: V2 XML Character Encoding, Numeric Entities & Mock Tally Round-Trip', () => {
  const complexOrder: V2OrderPayload = {
    voucherType: 'App Sales Order',
    voucherNo: 'APP/26-27/WEB-வணக்கம்-José-001',
    tallyGuid: '99999999-8888-7777-6666-555555555555',
    date: '2026-11-21',
    party: 'Acme & Sons <Fabrics> "Ltd" \'Special\' வணக்கம் José Müller ✨',
    address: [
      '14 Avinashi Road & Street <Cross> "North" \'West\' வணக்கம் Café 641603 📍',
      'Door 2 & 3 <Floor 1> "Tower" \'Annex\'',
    ],
    state: 'Tamil Nadu',
    pin: '641603',
    gstin: '33AAAAA0000A1Z5',
    narration: 'Customer remarks: & < > " \' வணக்கம் Urgent dispatch via Renée\'s Express 🚀',
    transporter: 'Kataria & Co <Express> "Fast" \'Safe\' வணக்கம் Transporteur Élite 🚛',
    deliveryPlace: 'Salem Hub <South> "Terminal" \'Main\' 🏢',
    agent: 'Super & Agent <East> "Lead" \'Prime\' ⭐',
    salesLedger: 'Domestic Sales & Orders <General> "Standard" \'Direct\'',
    cgstLedger: 'Output CGST A/C',
    sgstLedger: 'Output SGST A/C',
    cgst: 100,
    sgst: 100,
    igst: 0,
    total: 2200,
    lines: [
      {
        item: 'Silk & Cotton <Super> "Fine" \'Special\' வணக்கம் Café Poplin 📦',
        qty: 20,
        unit: 'Mtr',
        rate: 100,
        amount: 2000,
      },
    ],
    reason: 'Cancel reason: & < > " \' வணக்கம் Cancelled via René\'s desk ❌',
  };

  it('Create XML: encodes non-ASCII as numeric character references, well-formed XML with UTF-8 declaration', () => {
    const xml = buildAppSalesOrderXml(complexOrder, 'Create');

    // Carries explicit UTF-8 XML declaration
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="utf-8"?>'), 'Must start with UTF-8 declaration');

    // Entire XML string must be 100% 7-bit ASCII
    assert.match(xml, /^[\x00-\x7F]*$/, 'Output XML must contain only 7-bit ASCII characters');

    // Non-ASCII characters are converted to decimal numeric character references
    // Tamil வணக்கம்: வ(2997), ண(2979), க்(2965, 3021), க(2965), ம்(2990, 3021)
    assert.ok(xml.includes('&#2997;&#2979;&#2965;&#3021;&#2965;&#2990;&#3021;'), 'Tamil text must become numeric entities');

    // Accented Latin: José (é = 233), Müller (ü = 252), Café (é = 233), Renée (é = 233), Élite (É = 201)
    assert.ok(xml.includes('Jos&#233; M&#252;ller'), 'Accented Latin José Müller must be encoded');
    assert.ok(xml.includes('Caf&#233;'), 'Accented Café must be encoded');
    assert.ok(xml.includes('Ren&#233;e'), 'Accented Renée must be encoded');
    assert.ok(xml.includes('&#201;lite'), 'Accented Élite must be encoded');

    // Emojis: ✨ (10024), 📦 (128230), 🚀 (128640), 📍 (128205), 🚛 (128667), 🏢 (127970), ⭐ (11088)
    assert.ok(xml.includes('&#10024;'), 'Emoji ✨ must be encoded');
    assert.ok(xml.includes('&#128230;'), 'Emoji 📦 must be encoded');
    assert.ok(xml.includes('&#128640;'), 'Emoji 🚀 must be encoded');
    assert.ok(xml.includes('&#128205;'), 'Emoji 📍 must be encoded');
    assert.ok(xml.includes('&#128667;'), 'Emoji 🚛 must be encoded');

    // XML special characters &, <, >, " are escaped
    assert.ok(xml.includes('&amp;'), '& must be escaped to &amp;');
    assert.ok(xml.includes('&lt;'), '< must be escaped to &lt;');
    assert.ok(xml.includes('&gt;'), '> must be escaped to &gt;');
    assert.ok(xml.includes('&quot;'), '" must be escaped to &quot;');

    // Well-formed XML: must parse without error
    const root = parseXml(xml);
    const vchNode = find(root, 'VOUCHER')[0];
    assert.ok(vchNode, 'Parsed root must contain VOUCHER node');

    // When parsed/decoded, text content restores exact original strings
    assert.equal(text(vchNode, 'PARTYLEDGERNAME'), complexOrder.party);
    assert.equal(text(vchNode, 'NARRATION'), complexOrder.narration);
    const itemNode = find(vchNode, 'STOCKITEMNAME')[0];
    assert.equal(itemNode?.text, complexOrder.lines![0].item);
    const addrNode = find(vchNode, 'ADDRESS')[0];
    assert.equal(addrNode?.text, complexOrder.address![0]);
    const transporterNode = find(vchNode, 'BASICSHIPPEDBY')[0] || find(vchNode, 'SHIPPEDBY')[0] || find(vchNode, 'TRANSPORTER')[0];
    assert.equal(transporterNode?.text, complexOrder.transporter);
  });

  it('Alter XML: encodes non-ASCII in attributes (TAGVALUE) and text elements, round-trips cleanly', () => {
    const xml = buildAppSalesOrderXml(complexOrder, 'Alter');

    assert.ok(xml.startsWith('<?xml version="1.0" encoding="utf-8"?>'));
    assert.match(xml, /^[\x00-\x7F]*$/);

    // Attribute TAGVALUE has escaped numeric entities
    assert.ok(xml.includes('TAGVALUE="APP/26-27/WEB-&#2997;&#2979;&#2965;&#3021;&#2965;&#2990;&#3021;-Jos&#233;-001"'));

    // Well-formed XML
    const root = parseXml(xml);
    const vchNode = find(root, 'VOUCHER')[0];
    assert.ok(vchNode);
    assert.equal(vchNode.attrs['ACTION'], 'Alter');
    assert.equal(vchNode.attrs['TAGVALUE'], complexOrder.voucherNo);
    assert.equal(text(vchNode, 'VOUCHERNUMBER'), complexOrder.voucherNo);
    assert.equal(text(vchNode, 'PARTYLEDGERNAME'), complexOrder.party);
  });

  it('Cancel XML: encodes non-ASCII in cancel reason narration and TAGVALUE, round-trips cleanly', () => {
    const xml = buildAppSalesOrderCancelXml(complexOrder);

    assert.ok(xml.startsWith('<?xml version="1.0" encoding="utf-8"?>'));
    assert.match(xml, /^[\x00-\x7F]*$/);

    // Cancel reason has numeric entities
    assert.ok(xml.includes('Ren&#233;'));
    assert.ok(xml.includes('&#10060;'), 'Emoji ❌ must be encoded as numeric entity');

    // Well-formed XML
    const root = parseXml(xml);
    const vchNode = find(root, 'VOUCHER')[0];
    assert.ok(vchNode);
    assert.equal(vchNode.attrs['ACTION'], 'Cancel');
    assert.equal(text(vchNode, 'NARRATION'), complexOrder.reason);
  });

  it('Mock Tally end-to-end: receives encoded XML, stores decoded original text, and supports lookup by voucher number', async () => {
    const mockTally = await createMockTallyServer('ready');
    const tallyClient = new TallyClient(mockTally.url);

    // 1. Send Create XML
    const createXml = buildAppSalesOrderXml(complexOrder, 'Create');
    const createRes = await tallyClient.importXml(createXml);
    assert.equal(createRes.created, 1);
    assert.equal(createRes.errors.length, 0);

    // Verify Mock Tally stored the decoded original Unicode text
    const stored = mockTally.getStoredVouchers().find((v) => v.voucherNo === complexOrder.voucherNo);
    assert.ok(stored, 'Voucher must be stored in mock Tally');
    assert.equal(stored.voucherNo, complexOrder.voucherNo);
    assert.equal(stored.party, complexOrder.party);
    assert.equal(stored.narration, complexOrder.narration);
    assert.equal(stored.items?.[0], complexOrder.lines![0].item);
    assert.equal(stored.transporter, complexOrder.transporter);

    // 2. Lookup by voucher number containing non-ASCII / Tamil / accented characters
    const lookup = await tallyClient.lookupVoucher('App Sales Order', complexOrder.voucherNo);
    assert.equal(lookup.found, true);
    assert.equal(lookup.voucherNo, complexOrder.voucherNo);
    assert.equal(lookup.guid, complexOrder.tallyGuid);

    // 3. Send Alter XML
    const alterOrder = { ...complexOrder, narration: 'Altered: வணக்கம் Café updated 🚀' };
    const alterXml = buildAppSalesOrderXml(alterOrder, 'Alter');
    const alterRes = await tallyClient.importXml(alterXml);
    assert.equal(alterRes.created, 1);
    assert.equal(alterRes.errors.length, 0);

    const storedAltered = mockTally.getStoredVouchers().find((v) => v.voucherNo === complexOrder.voucherNo);
    assert.equal(storedAltered?.narration, alterOrder.narration);

    // 4. Send Cancel XML
    const cancelXml = buildAppSalesOrderCancelXml(complexOrder);
    const cancelRes = await tallyClient.importXml(cancelXml);
    assert.equal(cancelRes.created, 1);
    assert.equal(cancelRes.errors.length, 0);

    await mockTally.close();
  });
});

describe('B2: Outbox V2 Poll Loop & Push Engine', () => {
  it('Readiness failure: logs reason, sleeps, NEVER claims outbox, NEVER marks failed', async () => {
    const mockTally = await createMockTallyServer('no_company');

    let claimedCalled = false;
    let resultReported = false;

    const fakeApi: any = {
      claimOutbox: async () => {
        claimedCalled = true;
        return { items: [] };
      },
      reportOutboxResult: async () => {
        resultReported = true;
      },
    };

    const tallyClient = new TallyClient(mockTally.url);
    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Demo Mill Ltd',
    });

    await mockTally.close();

    assert.equal(res.readinessOk, false);
    assert.equal(res.notReadyReason, 'no_company');
    assert.equal(claimedCalled, false, 'claimOutbox must never be called when not ready');
    assert.equal(resultReported, false, 'reportOutboxResult must never be called when not ready');
  });

  it('Happy path: processes claimed order events in strict event_seq order and reports synced', async () => {
    const mockTally = await createMockTallyServer('ready');

    const orderId = '11111111-1111-1111-1111-111111111111';
    const reportedResults: any[] = [];

    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          // Order 1 events out of order to verify sorting by eventSeq
          {
            outboxId: 'outbox-2',
            orderId,
            eventSeq: 2,
            eventType: 'alter',
            tallyGuid: orderId,
            voucherNo: 'APP/26-27/D01-1001',
            payload: {
              voucherType: 'App Sales Order',
              voucherNo: 'APP/26-27/D01-1001',
              tallyGuid: orderId,
              date: '2026-11-21',
              party: 'Acme Cottons',
              lines: [{ item: 'Poplin', qty: 30, unit: 'Mtr', rate: 250, amount: 7500 }],
              total: 7500,
            },
          },
          {
            outboxId: 'outbox-1',
            orderId,
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: orderId,
            voucherNo: 'APP/26-27/D01-1001',
            payload: {
              voucherType: 'App Sales Order',
              voucherNo: 'APP/26-27/D01-1001',
              tallyGuid: orderId,
              date: '2026-11-21',
              party: 'Acme Cottons',
              lines: [{ item: 'Poplin', qty: 20, unit: 'Mtr', rate: 250, amount: 5000 }],
              total: 5000,
            },
          },
        ],
      }),
      reportOutboxResult: async (res: any) => {
        reportedResults.push(res);
      },
    };

    const tallyClient = new TallyClient(mockTally.url);
    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
    });

    await mockTally.close();

    assert.equal(res.readinessOk, true);
    assert.equal(res.claimedCount, 2);
    assert.equal(res.syncedCount, 2);
    assert.equal(reportedResults.length, 2);
    // Verifies eventSeq = 1 processed before eventSeq = 2
    assert.equal(reportedResults[0].outboxId, 'outbox-1');
    assert.equal(reportedResults[0].status, 'synced');
    assert.equal(reportedResults[1].outboxId, 'outbox-2');
    assert.equal(reportedResults[1].status, 'synced');
  });

  it('Failure isolation: if Order A event fails, Order A subsequent events are skipped, but Order B succeeds', async () => {
    const mockTally = await createMockTallyServer('ready');

    const orderA = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    const orderB = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
    const reportedResults: any[] = [];

    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'outbox-a1',
            orderId: orderA,
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: orderA,
            voucherNo: 'APP/26-27/D01-2001',
            payload: {
              voucherNo: 'APP/26-27/D01-2001',
              tallyGuid: orderA,
              date: '2026-11-21',
              party: 'Party A',
              lines: [],
              total: 1000,
            },
          },
          {
            outboxId: 'outbox-a2',
            orderId: orderA,
            eventSeq: 2,
            eventType: 'alter',
            tallyGuid: orderA,
            voucherNo: 'APP/26-27/D01-2001',
            payload: {
              voucherNo: 'APP/26-27/D01-2001',
              tallyGuid: orderA,
              date: '2026-11-21',
              party: 'Party A',
              lines: [],
              total: 2000,
            },
          },
          {
            outboxId: 'outbox-b1',
            orderId: orderB,
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: orderB,
            voucherNo: 'APP/26-27/D01-3001',
            payload: {
              voucherNo: 'APP/26-27/D01-3001',
              tallyGuid: orderB,
              date: '2026-11-21',
              party: 'Party B',
              lines: [],
              total: 1500,
            },
          },
        ],
      }),
      reportOutboxResult: async (res: any) => {
        reportedResults.push(res);
      },
    };

    // Override importXml on TallyClient to simulate Order A failure and Order B success
    const tallyClient = new TallyClient(mockTally.url);
    tallyClient.importXml = async (xml: string) => {
      if (xml.includes('APP/26-27/D01-2001')) {
        return {
          created: 0,
          altered: 0,
          deleted: 0,
          combined: 0,
          ignored: 0,
          errors: ['Voucher Number already exists: Duplicate voucher number not allowed'],
        };
      }
      return {
        created: 1,
        altered: 0,
        deleted: 0,
        combined: 0,
        ignored: 0,
        errors: [],
        alterId: 9001,
      };
    };

    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
    });

    await mockTally.close();

    assert.equal(res.claimedCount, 3);
    assert.equal(res.syncedCount, 1, 'Only Order B should be synced');
    assert.equal(res.needsReviewCount, 1, 'Order A seq 1 should transition to needs_review');

    // Order A seq 1 reported needs_review with DUPLICATE_NUMBER
    assert.equal(reportedResults[0].outboxId, 'outbox-a1');
    assert.equal(reportedResults[0].status, 'needs_review');
    assert.equal(reportedResults[0].errorCode, 'DUPLICATE_NUMBER');

    // Order A seq 2 was SKIPPED this cycle!
    assert.ok(
      !reportedResults.some((r) => r.outboxId === 'outbox-a2'),
      'Order A seq 2 must be skipped after earlier event failure',
    );

    // Order B seq 1 succeeded and was reported synced
    assert.equal(reportedResults[1].outboxId, 'outbox-b1');
    assert.equal(reportedResults[1].status, 'synced');
  });

  it('409 lease conflict handling: drops batch immediately on 409 ApiError to re-claim', async () => {
    const mockTally = await createMockTallyServer('ready');

    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'outbox-conflict-1',
            orderId: 'order-c1',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: 'guid-c1',
            voucherNo: 'APP/26-27/D01-9001',
            payload: {
              voucherNo: 'APP/26-27/D01-9001',
              tallyGuid: 'guid-c1',
              date: '2026-11-21',
              party: 'Conflict Co',
              lines: [],
              total: 1000,
            },
          },
          {
            outboxId: 'outbox-conflict-2',
            orderId: 'order-c2',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: 'guid-c2',
            voucherNo: 'APP/26-27/D01-9002',
            payload: {
              voucherNo: 'APP/26-27/D01-9002',
              tallyGuid: 'guid-c2',
              date: '2026-11-21',
              party: 'Conflict Co 2',
              lines: [],
              total: 2000,
            },
          },
        ],
      }),
      reportOutboxResult: async () => {
        throw new ApiError(409, 'Lease expired or claimed by another worker');
      },
    };

    const tallyClient = new TallyClient(mockTally.url);
    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
    });

    await mockTally.close();

    assert.equal(res.aborted409, true, 'Batch should abort on 409');
    assert.equal(res.processedCount, 1, 'Should stop processing remaining items after 409');
  });

  it('Error classification: maps Tally error messages to structured codes', () => {
    assert.equal(
      classifyTallyError(['Date is before locked period for company']),
      'LOCKED_PERIOD',
    );
    assert.equal(
      classifyTallyError(["Ledger 'Special Output CGST' does not exist"]),
      'LEDGER_MISSING',
    );
    assert.equal(
      classifyTallyError(["Stock Item 'Super Silk 100s' does not exist"]),
      'ITEM_MISSING',
    );
    assert.equal(
      classifyTallyError(['Voucher number already exists in App Sales Order']),
      'DUPLICATE_NUMBER',
    );
    assert.equal(
      classifyTallyError(['Some unexpected internal database error']),
      'UNKNOWN',
    );
  });
});

describe('B4, B5, B6: Conflict resolution, dropped responses, validation, and reconciliation', () => {
  it('1. Duplicate voucher number with SAME GUID -> marks synced', async () => {
    const mockTally = await createMockTallyServer('duplicate_number');
    const voucherNo = 'APP/26-27/D01-7001';
    const guid = '11111111-7001-7001-7001-111111111111';

    // Seed mock Tally's lookup with matching GUID
    mockTally.storeVoucher({
      voucherNo,
      voucherType: 'App Sales Order',
      guid,
      alterId: 601,
      amount: 5000,
    });

    const reported: any[] = [];
    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'outbox-dup-same',
            orderId: 'order-dup-same',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: guid,
            voucherNo,
            payload: {
              voucherType: 'App Sales Order',
              voucherNo,
              tallyGuid: guid,
              date: '2026-11-21',
              party: 'Acme Party',
              lines: [],
              total: 5000,
            },
          },
        ],
      }),
      reportOutboxResult: async (res: any) => reported.push(res),
    };

    const tallyClient = new TallyClient(mockTally.url);
    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
    });
    await mockTally.close();

    assert.equal(res.syncedCount, 1);
    assert.equal(res.needsReviewCount, 0);
    assert.equal(reported.length, 1);
    assert.equal(reported[0].status, 'synced');
    assert.equal(reported[0].tallyAlterid, 601);
  });

  it('2. Duplicate voucher number with DIFFERENT GUID -> marks needs_review DUPLICATE_NUMBER', async () => {
    const mockTally = await createMockTallyServer('duplicate_number');
    const voucherNo = 'APP/26-27/D01-7002';

    // Seed mock Tally with a different GUID
    mockTally.storeVoucher({
      voucherNo,
      voucherType: 'App Sales Order',
      guid: 'DIFFERENT-EXISTING-GUID',
      alterId: 602,
      amount: 4500,
    });

    const reported: any[] = [];
    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'outbox-dup-diff',
            orderId: 'order-dup-diff',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: 'OUR-NEW-GUID-7002',
            voucherNo,
            payload: {
              voucherType: 'App Sales Order',
              voucherNo,
              tallyGuid: 'OUR-NEW-GUID-7002',
              date: '2026-11-21',
              party: 'Acme Party',
              lines: [],
              total: 4500,
            },
          },
        ],
      }),
      reportOutboxResult: async (res: any) => reported.push(res),
    };

    const tallyClient = new TallyClient(mockTally.url);
    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
    });
    await mockTally.close();

    assert.equal(res.syncedCount, 0);
    assert.equal(res.needsReviewCount, 1);
    assert.equal(reported.length, 1);
    assert.equal(reported[0].status, 'needs_review');
    assert.equal(reported[0].errorCode, 'DUPLICATE_NUMBER');
    assert.match(reported[0].errorMessage, /DIFFERENT-EXISTING-GUID/);
  });

  it('3. Response dropped after create: targeted lookup finds it -> marks synced', async () => {
    const mockTally = await createMockTallyServer('response_dropped');
    const voucherNo = 'APP/26-27/D01-7003';
    const guid = '11111111-7003-7003-7003-111111111111';

    // Simulates voucher was committed before connection dropped
    mockTally.storeVoucher({
      voucherNo,
      voucherType: 'App Sales Order',
      guid,
      alterId: 603,
      amount: 3000,
    });

    const reported: any[] = [];
    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'outbox-drop-found',
            orderId: 'order-drop-found',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: guid,
            voucherNo,
            payload: {
              voucherType: 'App Sales Order',
              voucherNo,
              tallyGuid: guid,
              date: '2026-11-21',
              party: 'Acme Party',
              lines: [],
              total: 3000,
            },
          },
        ],
      }),
      reportOutboxResult: async (res: any) => reported.push(res),
    };

    const tallyClient = new TallyClient(mockTally.url);
    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
    });
    await mockTally.close();

    assert.equal(res.syncedCount, 1);
    assert.equal(res.transientFailureCount, 0);
    assert.equal(reported.length, 1);
    assert.equal(reported[0].status, 'synced');
    assert.equal(reported[0].tallyAlterid, 603);
  });

  it('4. Response dropped and lookup finds nothing -> transient failure retry, NEVER marked failed', async () => {
    const mockTally = await createMockTallyServer('response_dropped');
    const voucherNo = 'APP/26-27/D01-7004';
    const guid = '11111111-7004-7004-7004-111111111111';

    // Do NOT store voucher: lookup will return found: false

    const reported: any[] = [];
    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'outbox-drop-notfound',
            orderId: 'order-drop-notfound',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: guid,
            voucherNo,
            payload: {
              voucherType: 'App Sales Order',
              voucherNo,
              tallyGuid: guid,
              date: '2026-11-21',
              party: 'Acme Party',
              lines: [],
              total: 3000,
            },
          },
        ],
      }),
      reportOutboxResult: async (res: any) => reported.push(res),
    };

    const tallyClient = new TallyClient(mockTally.url);
    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
    });
    await mockTally.close();

    assert.equal(res.transientFailureCount, 1);
    assert.equal(res.syncedCount, 0);
    assert.equal(res.needsReviewCount, 0);
    assert.equal(res.failedCount, 0);
    assert.equal(reported.length, 0, 'Must NOT report failure to API on transient failure');
  });

  it('5. Locked period: Tally returns locked period error -> marks needs_review LOCKED_PERIOD', async () => {
    const mockTally = await createMockTallyServer('locked_period');

    const reported: any[] = [];
    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'outbox-locked',
            orderId: 'order-locked',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: 'guid-locked',
            voucherNo: 'APP/26-27/D01-7005',
            payload: {
              voucherType: 'App Sales Order',
              voucherNo: 'APP/26-27/D01-7005',
              tallyGuid: 'guid-locked',
              date: '2025-01-01',
              party: 'Acme Party',
              lines: [],
              total: 1000,
            },
          },
        ],
      }),
      reportOutboxResult: async (res: any) => reported.push(res),
    };

    const tallyClient = new TallyClient(mockTally.url);
    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
    });
    await mockTally.close();

    assert.equal(res.needsReviewCount, 1);
    assert.equal(reported.length, 1);
    assert.equal(reported[0].status, 'needs_review');
    assert.equal(reported[0].errorCode, 'LOCKED_PERIOD');
  });

  it('6. Missing ledger: Tally returns missing ledger error -> marks needs_review LEDGER_MISSING', async () => {
    const mockTally = await createMockTallyServer('missing_ledger');

    const reported: any[] = [];
    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'outbox-missing-ledger',
            orderId: 'order-missing-ledger',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: 'guid-missing-ledger',
            voucherNo: 'APP/26-27/D01-7006',
            payload: {
              voucherType: 'App Sales Order',
              voucherNo: 'APP/26-27/D01-7006',
              tallyGuid: 'guid-missing-ledger',
              date: '2026-11-21',
              party: 'Acme Party',
              lines: [],
              total: 1000,
            },
          },
        ],
      }),
      reportOutboxResult: async (res: any) => reported.push(res),
    };

    const tallyClient = new TallyClient(mockTally.url);
    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
    });
    await mockTally.close();

    assert.equal(res.needsReviewCount, 1);
    assert.equal(reported.length, 1);
    assert.equal(reported[0].status, 'needs_review');
    assert.equal(reported[0].errorCode, 'LEDGER_MISSING');
  });

  it('7. Missing item: Tally returns missing stock item error -> marks needs_review ITEM_MISSING', async () => {
    const mockTally = await createMockTallyServer('missing_item');

    const reported: any[] = [];
    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'outbox-missing-item',
            orderId: 'order-missing-item',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: 'guid-missing-item',
            voucherNo: 'APP/26-27/D01-7007',
            payload: {
              voucherType: 'App Sales Order',
              voucherNo: 'APP/26-27/D01-7007',
              tallyGuid: 'guid-missing-item',
              date: '2026-11-21',
              party: 'Acme Party',
              lines: [{ item: 'Unknown Silk', qty: 10, unit: 'Mtr', rate: 100, amount: 1000 }],
              total: 1000,
            },
          },
        ],
      }),
      reportOutboxResult: async (res: any) => reported.push(res),
    };

    const tallyClient = new TallyClient(mockTally.url);
    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
    });
    await mockTally.close();

    assert.equal(res.needsReviewCount, 1);
    assert.equal(reported.length, 1);
    assert.equal(reported[0].status, 'needs_review');
    assert.equal(reported[0].errorCode, 'ITEM_MISSING');
  });

  it('8. Unknown master caught by pre-flight validation -> marks needs_review before sending to Tally', async () => {
    const mockTally = await createMockTallyServer('ready');

    const masterCache: MasterCache = {
      fetchedAt: new Date(),
      ledgers: new Set(['acme party', 'domestic sales']),
      items: new Set(['poplin 40s']),
      units: new Set(['mtr']),
      taxLedgers: new Set(['output cgst']),
    };

    const reported: any[] = [];
    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'outbox-preflight-fail',
            orderId: 'order-preflight-fail',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: 'guid-preflight-fail',
            voucherNo: 'APP/26-27/D01-7008',
            payload: {
              voucherType: 'App Sales Order',
              voucherNo: 'APP/26-27/D01-7008',
              tallyGuid: 'guid-preflight-fail',
              date: '2026-11-21',
              party: 'Acme Party',
              salesLedger: 'Domestic Sales',
              lines: [{ item: 'Nonexistent Fabric 100s', qty: 10, unit: 'Mtr', rate: 100, amount: 1000 }],
              total: 1000,
            },
          },
        ],
      }),
      reportOutboxResult: async (res: any) => reported.push(res),
    };

    const tallyClient = new TallyClient(mockTally.url);
    let importCalled = false;
    tallyClient.importXml = async () => {
      importCalled = true;
      return { created: 1, altered: 0, deleted: 0, combined: 0, ignored: 0, errors: [] };
    };

    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
      masterCache,
    });
    await mockTally.close();

    assert.equal(importCalled, false, 'Pre-flight validation failure must NEVER send XML to Tally');
    assert.equal(res.needsReviewCount, 1);
    assert.equal(reported.length, 1);
    assert.equal(reported[0].status, 'needs_review');
    assert.equal(reported[0].errorCode, 'ITEM_MISSING');
    assert.match(reported[0].errorMessage, /Nonexistent Fabric 100s/);
  });

  it('9. Wrong company open -> not_ready, cycle skipped, outbox never claimed, no fail', async () => {
    const mockTally = await createMockTallyServer('wrong_company');

    let claimCalled = false;
    const fakeApi: any = {
      claimOutbox: async () => {
        claimCalled = true;
        return { items: [] };
      },
      reportOutboxResult: async () => {
        assert.fail('reportOutboxResult must not be called when wrong company is open');
      },
    };

    const tallyClient = new TallyClient(mockTally.url);
    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
    });
    await mockTally.close();

    assert.equal(res.readinessOk, false);
    assert.equal(res.notReadyReason, 'wrong_company');
    assert.equal(claimCalled, false);
    assert.equal(res.claimedCount, 0);
    assert.equal(res.failedCount, 0);
  });

  it('10. Reconciliation mismatch both ways -> discrepancies detected and reported to API', async () => {
    const mockTally = await createMockTallyServer('ready');

    // Seed Tally with 3 vouchers
    mockTally.storeVoucher({ voucherNo: 'APP/26-27/D01-0001', voucherType: 'App Sales Order', guid: 'g1', alterId: 101, amount: 1000 });
    mockTally.storeVoucher({ voucherNo: 'APP/26-27/D01-0002', voucherType: 'App Sales Order', guid: 'g2', alterId: 102, amount: 2500 }); // Amount mismatch in Tally
    mockTally.storeVoucher({ voucherNo: 'APP/26-27/D01-0004', voucherType: 'App Sales Order', guid: 'g4', alterId: 104, amount: 4000 }); // Extra in Tally

    const appVouchers = [
      { voucherNo: 'APP/26-27/D01-0001', amount: 1000 },
      { voucherNo: 'APP/26-27/D01-0002', amount: 2000 }, // Mismatch: App says 2000, Tally has 2500
      { voucherNo: 'APP/26-27/D01-0003', amount: 3000 }, // Missing in Tally
    ];

    let postedPayload: any = null;
    const fakeApi: any = {
      postReconciliation: async (payload: any) => {
        postedPayload = payload;
        return { id: 'recon-rec-1', status: payload.status };
      },
    };

    const tallyClient = new TallyClient(mockTally.url);
    const result = await runReconciliation(fakeApi, tallyClient, {
      voucherType: 'App Sales Order',
      appVouchers,
    });
    await mockTally.close();

    assert.equal(result.status, 'discrepancy_detected');
    assert.equal(result.discrepanciesCount, 3);
    assert.ok(postedPayload);
    assert.equal(postedPayload.status, 'discrepancy_detected');
    assert.equal(postedPayload.appCount, 3);
    assert.equal(postedPayload.tallyCount, 3);
    assert.equal(postedPayload.maxTallyAlterid, 104);

    // Verify discrepancies contain missing_in_tally, missing_in_app, and amount_mismatch
    const issues = postedPayload.discrepancies;
    assert.ok(issues.some((d: any) => d.issue === 'amount_mismatch' && d.voucherNo === 'APP/26-27/D01-0002'));
    assert.ok(issues.some((d: any) => d.issue === 'missing_in_tally' && d.voucherNo === 'APP/26-27/D01-0003'));
    assert.ok(issues.some((d: any) => d.issue === 'missing_in_app' && d.voucherNo === 'APP/26-27/D01-0004'));
  });

  it('11. Standard Sales Order fallback sends VOUCHERNUMBER=orderRef on Create and reports back Tally GUID & voucherNo', async () => {
    const createXml = buildAppSalesOrderXml(
      {
        voucherType: 'Sales Order',
        voucherNo: '60/26-27',
        orderRef: '60/26-27',
        tallyGuid: 'order-uuid-60',
        date: '2026-12-01',
        party: 'KVR Garments',
        total: 66300,
        lines: [{ item: 'Test Fabric', qty: 100, unit: 'Mtr', rate: 663, amount: 66300 }],
      },
      'Create',
    );
    assert.match(createXml, /<VOUCHERTYPENAME>Sales Order<\/VOUCHERTYPENAME>/);
    assert.match(createXml, /<VOUCHERNUMBER>60\/26-27<\/VOUCHERNUMBER>/);
    assert.match(createXml, /<REFERENCE>60\/26-27<\/REFERENCE>/);
    assert.doesNotMatch(createXml, /<BASICORDERREF>/);

    const mockTally = await createMockTallyServer('ready');
    const reported: any[] = [];
    const fakeApi: any = {
      claimOutbox: async () => ({
        items: [
          {
            outboxId: 'out-60',
            orderId: 'order-uuid-60',
            eventSeq: 1,
            eventType: 'create',
            tallyGuid: 'order-uuid-60',
            voucherNo: '60/26-27',
            retryCount: 0,
            attempts: 1,
            payload: {
              voucherType: 'App Sales Order',
              voucherNo: '60/26-27',
              orderRef: '60/26-27',
              tallyGuid: 'order-uuid-60',
              date: '2026-12-01',
              party: 'KVR Garments',
              total: 66300,
              lines: [{ item: 'Test Fabric', qty: 100, unit: 'Mtr', rate: 663, amount: 66300 }],
            },
          },
        ],
      }),
      reportOutboxResult: async (res: any) => reported.push(res),
    };

    const tallyClient = new TallyClient(mockTally.url);
    // Simulate Tally returning a real Tally-format GUID on readback after importXml
    tallyClient.lookupVoucher = async () => ({
      found: true,
      voucherNo: '60/26-27',
      guid: '85a941fa-00000060',
      remoteId: 'order-uuid-60',
      alterId: 777,
    });

    const res = await runV2SyncCycle(fakeApi, tallyClient, {
      expectedCompany: 'Centuary Processing Mills',
    });
    await mockTally.close();

    assert.equal(res.syncedCount, 1);
    assert.equal(reported.length, 1);
    assert.equal(reported[0].status, 'synced');
    assert.equal(reported[0].tallyGuid, '85a941fa-00000060');
    assert.equal(reported[0].tallyVoucherNo, '60/26-27');
    assert.equal(reported[0].tallyAlterid, 777);
  });
});
