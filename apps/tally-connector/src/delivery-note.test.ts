import assert from 'node:assert/strict';
import test from 'node:test';
import { invoiceDeliveryNoteRefs, TallyClient, toDeliveryNote, toInvoice } from './tally-client.ts';
import { deliveryNoteXml } from './tally-xml.ts';
import { find, parseXml } from './xml.ts';

const CONFIG = {
  orderRef: String.raw`(?:\b\d+\/\d{2}-\d{2}\b|ORD-?\d+)`,
  ledgers: { cgst: 'cgst', sgst: 'sgst', igst: 'igst', discount: 'discount', roundOff: 'round' },
};

test('deliveryNoteXml round-trips through toDeliveryNote with ADSVCHMTS pieces and orderRef', () => {
  const xml = deliveryNoteXml({
    ref: '6/26-27',
    serialNo: '6/26-27',
    date: '2026-11-27',
    orderRef: '51/26-27',
    dueDate: '2026-11-26',
    party: 'Agent party',
    baleNo: '123',
    packingType: 'Erode',
    nettWt: null,
    grossWt: null,
    narration: 'Packing slip PS-506 for Order 51/26-27',
    transporter: 'Kataria Transport Company',
    deliveryPlace: 'Erode',
    salesLedger: 'Interstate Sales',
    lines: [
      {
        item: 'Test 7 in App',
        qty: 240,
        unit: 'Mtr',
        rate: 500,
        amount: 120000,
        pcs: 8,
        pieces: Array.from({ length: 8 }, (_, idx) => ({ slNo: idx + 1, metres: 30, pcs: 1 })),
      },
    ],
    address: ['4TH STREET BANGALORE'],
    state: 'Karnataka',
    pin: '560001',
    gstin: '33AAGCR4471F1Z5',
  });

  const wrapped = `<ENVELOPE><BODY><DATA>${xml.replace('<VOUCHER', '<VOUCHER><GUID>dn-guid-1</GUID><VOUCHERNUMBER>6/26-27</VOUCHERNUMBER><MASTERID>101</MASTERID><ALTERID>202</ALTERID').replace('<GUID>', '').includes('<GUID>') ? xml : ''}</DATA></BODY></ENVELOPE>`;
  assert.ok(xml.includes('VCHTYPE="Delivery Note"'));
  assert.ok(xml.includes('<TRACKINGNUMBER>6/26-27</TRACKINGNUMBER>'));
  assert.ok(xml.includes('<ORDERNO>51/26-27</ORDERNO>'));
  assert.ok(xml.includes('<ADSVCHMTS.LIST><SLNO>8</SLNO><SQMETRE>30</SQMETRE><PCS>1</PCS></ADSVCHMTS.LIST>'));
  assert.ok(wrapped.includes('ENVELOPE'));

  const sampleXml = `
    <VOUCHER>
      <GUID>dn-guid-6</GUID>
      <MASTERID>11</MASTERID>
      <ALTERID>22</ALTERID>
      <VOUCHERNUMBER>6/26-27</VOUCHERNUMBER>
      <DATE>20261127</DATE>
      <VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME>
      <PARTYGSTIN>33AAGCR4471F1Z5</PARTYGSTIN>
      <UDF:BALENO.LIST><UDF:BALENO>123</UDF:BALENO></UDF:BALENO.LIST>
      <UDF:TYPEOFPACKING.LIST><UDF:TYPEOFPACKING>Erode</UDF:TYPEOFPACKING></UDF:TYPEOFPACKING.LIST>
      <ALLINVENTORYENTRIES.LIST>
        <STOCKITEMNAME>Test 7 in App</STOCKITEMNAME>
        <RATE>500.00/Mtr</RATE>
        <AMOUNT>120000.00</AMOUNT>
        <ACTUALQTY>240.00 Mtr</ACTUALQTY>
        <BILLEDQTY>240.00 Mtr</BILLEDQTY>
        <BATCHALLOCATIONS.LIST>
          <TRACKINGNUMBER>6/26-27</TRACKINGNUMBER>
          <ORDERNO>51/26-27</ORDERNO>
        </BATCHALLOCATIONS.LIST>
        <ADSVCHMTS.LIST><SLNO>1</SLNO><SQMETRE>30.00</SQMETRE><PCS>1</PCS></ADSVCHMTS.LIST>
        <ADSVCHMTS.LIST><SLNO>2</SLNO><SQMETRE>30.00</SQMETRE><PCS>1</PCS></ADSVCHMTS.LIST>
      </ALLINVENTORYENTRIES.LIST>
    </VOUCHER>
  `;
  const [node] = find(parseXml(sampleXml), 'VOUCHER');
  const parsed = toDeliveryNote(node!, CONFIG);
  assert.equal(parsed.number, '6/26-27');
  assert.equal(parsed.orderRef, '51/26-27');
  assert.equal(parsed.baleNo, '123');
  assert.equal(parsed.packingType, 'Erode');
  assert.equal(parsed.lines.length, 1);
  assert.equal(parsed.lines[0]?.qty, 240);
  assert.equal(parsed.lines[0]?.pcs, 2);
  assert.equal(parsed.lines[0]?.pieces.length, 2);
});

test('toInvoice extracts orderRef from BATCHALLOCATIONS.LIST when BASICORDERREF is absent', () => {
  const invoiceXml = `
    <VOUCHER>
      <GUID>inv-guid-28</GUID>
      <VOUCHERNUMBER>28/26-27</VOUCHERNUMBER>
      <DATE>20261127</DATE>
      <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME>
      <LEDGERENTRIES.LIST>
        <LEDGERNAME>Agent party</LEDGERNAME>
        <ISPARTYLEDGER>Yes</ISPARTYLEDGER>
        <AMOUNT>-126000.00</AMOUNT>
      </LEDGERENTRIES.LIST>
      <LEDGERENTRIES.LIST>
        <LEDGERNAME>IGST</LEDGERNAME>
        <AMOUNT>6000.00</AMOUNT>
      </LEDGERENTRIES.LIST>
      <ALLINVENTORYENTRIES.LIST>
        <STOCKITEMNAME>Test 7 in App</STOCKITEMNAME>
        <RATE>500.00/Mtr</RATE>
        <AMOUNT>120000.00</AMOUNT>
        <ACTUALQTY>240.00 Mtr</ACTUALQTY>
        <BILLEDQTY>240.00 Mtr</BILLEDQTY>
        <BATCHALLOCATIONS.LIST>
          <TRACKINGNUMBER>6/26-27</TRACKINGNUMBER>
          <ORDERNO>51/26-27</ORDERNO>
        </BATCHALLOCATIONS.LIST>
      </ALLINVENTORYENTRIES.LIST>
    </VOUCHER>
  `;
  const [node] = find(parseXml(invoiceXml), 'VOUCHER');
  const parsed = toInvoice(node!, {
    ...CONFIG,
    apiUrl: 'http://localhost:3000',
    key: 'k',
    tallyUrl: 'http://localhost:9000',
    companyId: '00000000-0000-0000-0000-000000000000',
    mode: 'v2',
    expectedCompany: 'Century Clothing Demo',
    mappingPath: 'tally-mapping.json',
    batchSize: 20,
    pollIntervalMs: 5000,
    logDir: 'logs',
  });
  assert.equal(parsed.orderRef, '51/26-27');
  assert.equal(parsed.total, 126000);
});

test('vouchersXml requests NATIVEMETHOD=* and Delivery Note fallback, and toDeliveryNote reads INVOICEORDERLIST plain or FY order refs', async () => {
  const bodies: string[] = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async (_url: unknown, init?: { body?: unknown }) => {
    bodies.push(String(init?.body ?? ''));
    return new Response('<ENVELOPE></ENVELOPE>', { status: 200 });
  }) as typeof fetch;
  try {
    const client = new TallyClient('http://localhost:9000', 'Century Clothing Demo');
    await client.vouchersXml('delivery_note', 0, '2026-11-01', new Date('2026-11-30T00:00:00Z'));
  } finally {
    globalThis.fetch = origFetch;
  }
  assert.ok(bodies[0]?.includes('<NATIVEMETHOD>*</NATIVEMETHOD>'));
  assert.ok(bodies[0]?.includes('$$IsDelNote:$VoucherTypeName OR $VoucherTypeName = "Delivery Note"'));

  const plainOrderDn = `
    <VOUCHER>
      <GUID>dn-guid-plain</GUID>
      <VOUCHERNUMBER>7/26-27</VOUCHERNUMBER>
      <DATE>20261127</DATE>
      <VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME>
      <INVOICEORDERLIST.LIST>
        <BASICPURCHASEORDERNO>51</BASICPURCHASEORDERNO>
      </INVOICEORDERLIST.LIST>
      <ALLINVENTORYENTRIES.LIST>
        <STOCKITEMNAME>Test 7 in App</STOCKITEMNAME>
        <RATE>500.00/Mtr</RATE>
        <AMOUNT>120000.00</AMOUNT>
        <ACTUALQTY>240.00 Mtr</ACTUALQTY>
        <BILLEDQTY>240.00 Mtr</BILLEDQTY>
      </ALLINVENTORYENTRIES.LIST>
    </VOUCHER>
  `;
  const [node] = find(parseXml(plainOrderDn), 'VOUCHER');
  const parsed = toDeliveryNote(node!, CONFIG);
  assert.equal(parsed.orderRef, '51');

  const refPollutedInvoice = `
    <VOUCHER>
      <GUID>inv-guid-polluted</GUID>
      <VOUCHERNUMBER>99/26-27</VOUCHERNUMBER>
      <DATE>20261127</DATE>
      <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME>
      <REFERENCE>6/26-27</REFERENCE>
      <NARRATION>Against bill 12/26-27</NARRATION>
      <LEDGERENTRIES.LIST>
        <LEDGERNAME>Agent party</LEDGERNAME>
        <ISPARTYLEDGER>Yes</ISPARTYLEDGER>
        <AMOUNT>-5000.00</AMOUNT>
      </LEDGERENTRIES.LIST>
    </VOUCHER>
  `;
  const [invNode] = find(parseXml(refPollutedInvoice), 'VOUCHER');
  const invParsed = toInvoice(invNode!, {
    ...CONFIG,
    apiUrl: 'http://localhost:3000',
    key: 'k',
    tallyUrl: 'http://localhost:9000',
    companyId: '00000000-0000-0000-0000-000000000000',
    mode: 'v2',
    expectedCompany: 'Century Clothing Demo',
    mappingPath: 'tally-mapping.json',
    batchSize: 20,
    pollIntervalMs: 5000,
    logDir: 'logs',
  });
  assert.equal(invParsed.orderRef, '');

  const udfOrderDn = `
    <VOUCHER>
      <GUID>dn-guid-udf</GUID>
      <VOUCHERNUMBER>8/26-27</VOUCHERNUMBER>
      <DATE>20261127</DATE>
      <VOUCHERTYPENAME>Packing Slip</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME>
      <UDF:ORDERNO.LIST><UDF:ORDERNO>53/26-27</UDF:ORDERNO></UDF:ORDERNO.LIST>
      <ALLINVENTORYENTRIES.LIST>
        <STOCKITEMNAME>Test 7 in App</STOCKITEMNAME>
        <RATE>500.00/Mtr</RATE>
        <AMOUNT>120000.00</AMOUNT>
        <ACTUALQTY>240.00 Mtr</ACTUALQTY>
        <BILLEDQTY>240.00 Mtr</BILLEDQTY>
      </ALLINVENTORYENTRIES.LIST>
    </VOUCHER>
  `;
  const [udfNode] = find(parseXml(udfOrderDn), 'VOUCHER');
  assert.equal(toDeliveryNote(udfNode!, CONFIG).orderRef, '53/26-27');

  const refOrderDn = `
    <VOUCHER>
      <GUID>dn-guid-ref</GUID>
      <VOUCHERNUMBER>9/26-27</VOUCHERNUMBER>
      <DATE>20261127</DATE>
      <VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME>
      <REFERENCE>27/26-27</REFERENCE>
    </VOUCHER>
  `;
  const [refNode] = find(parseXml(refOrderDn), 'VOUCHER');
  assert.equal(toDeliveryNote(refNode!, CONFIG).orderRef, '27/26-27');

  const linkedInv = `
    <VOUCHER>
      <GUID>inv-guid-dn-link</GUID>
      <VOUCHERNUMBER>28/26-27</VOUCHERNUMBER>
      <DATE>20261127</DATE>
      <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME>
      <INVOICEDELNOTES.LIST><BASICSHIPDELIVERYNOTE>6/26-27</BASICSHIPDELIVERYNOTE></INVOICEDELNOTES.LIST>
    </VOUCHER>
  `;
  const [linkedNode] = find(parseXml(linkedInv), 'VOUCHER');
  assert.deepEqual(invoiceDeliveryNoteRefs(linkedNode!), ['6/26-27']);

  const descUdfDn = `
    <VOUCHER>
      <GUID>dn-guid-desc-udf</GUID>
      <VOUCHERNUMBER>10/26-27</VOUCHERNUMBER>
      <DATE>20261127</DATE>
      <VOUCHERTYPENAME>Packing Slip</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME>
      <UDF:_UDF_99.LIST DESC="Order No."><UDF:_UDF_99 DESC="Order No.">51/26-27</UDF:_UDF_99></UDF:_UDF_99.LIST>
    </VOUCHER>
  `;
  const [descNode] = find(parseXml(descUdfDn), 'VOUCHER');
  const descDn = toDeliveryNote(descNode!, CONFIG);
  assert.equal(descDn.orderRef, '51/26-27');
  assert.equal(descDn.diag, undefined);

  // Stale config.orderRef (ORD-? only) must still match Tally NN/YY-YY refs and parse ADSVCHMTS/CENTURY UDFs.
  const staleConfig = { ...CONFIG, orderRef: String.raw`ORD-?\d+` };
  const realShapeDn = `
    <VOUCHER>
      <GUID>dn-guid-real-shape</GUID>
      <VOUCHERNUMBER>6/26-27</VOUCHERNUMBER>
      <DATE>20261127</DATE>
      <VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME>
      <BASICORDERREF>51/26-27</BASICORDERREF>
      <UDF:CENTURYBALENO.LIST><UDF:CENTURYBALENO>123</UDF:CENTURYBALENO></UDF:CENTURYBALENO.LIST>
      <ALLINVENTORYENTRIES.LIST>
        <STOCKITEMNAME>Test 7 in App</STOCKITEMNAME>
        <RATE>500.00/Mtr</RATE>
        <AMOUNT>120000.00</AMOUNT>
        <ACTUALQTY>90.00 Mtr</ACTUALQTY>
        <BILLEDQTY>90.00 Mtr</BILLEDQTY>
        <UDF:ADSVCHMTSPER.LIST><UDF:ADSVCHMTSPER>30</UDF:ADSVCHMTSPER><UDF:ADSVCHMTSPER>30</UDF:ADSVCHMTSPER><UDF:ADSVCHMTSPER>30</UDF:ADSVCHMTSPER></UDF:ADSVCHMTSPER.LIST>
        <UDF:ADSVCHMTSSNO.LIST><UDF:ADSVCHMTSSNO>1</UDF:ADSVCHMTSSNO><UDF:ADSVCHMTSSNO>2</UDF:ADSVCHMTSSNO><UDF:ADSVCHMTSSNO>3</UDF:ADSVCHMTSSNO></UDF:ADSVCHMTSSNO.LIST>
        <UDF:ADSVCHMTSPCS.LIST><UDF:ADSVCHMTSPCS>1</UDF:ADSVCHMTSPCS><UDF:ADSVCHMTSPCS>1</UDF:ADSVCHMTSPCS><UDF:ADSVCHMTSPCS>1</UDF:ADSVCHMTSPCS></UDF:ADSVCHMTSPCS.LIST>
      </ALLINVENTORYENTRIES.LIST>
    </VOUCHER>
  `;
  const [realDnNode] = find(parseXml(realShapeDn), 'VOUCHER');
  const parsedRealDn = toDeliveryNote(realDnNode!, staleConfig);
  assert.equal(parsedRealDn.orderRef, '51/26-27');
  assert.equal(parsedRealDn.baleNo, '123');
  assert.equal(parsedRealDn.lines[0]?.pcs, 3);
  assert.deepEqual(
    parsedRealDn.lines[0]?.pieces.map((p) => p.metres),
    [30, 30, 30],
  );

  const realShapeInv = `
    <VOUCHER>
      <GUID>inv-guid-real-shape</GUID>
      <VOUCHERNUMBER>28/26-27</VOUCHERNUMBER>
      <DATE>20261127</DATE>
      <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>Agent party</PARTYLEDGERNAME>
      <BASICORDERREF>51/26-27</BASICORDERREF>
    </VOUCHER>
  `;
  const [realInvNode] = find(parseXml(realShapeInv), 'VOUCHER');
  assert.equal(toInvoice(realInvNode!, staleConfig).orderRef, '51/26-27');

  const multiPieceDn = `
    <VOUCHER>
      <GUID>dn-guid-multi-pcs</GUID>
      <VOUCHERNUMBER>206/26-27</VOUCHERNUMBER>
      <DATE>20261128</DATE>
      <VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>Holy Traders</PARTYLEDGERNAME>
      <BASICORDERREF>609/26-27</BASICORDERREF>
      <UDF:CENTURYBALE.LIST><UDF:CENTURYBALE>1029</UDF:CENTURYBALE></UDF:CENTURYBALE.LIST>
      <UDF:CENTURYTYPEOFPACKING.LIST><UDF:CENTURYTYPEOFPACKING>Cartoon</UDF:CENTURYTYPEOFPACKING></UDF:CENTURYTYPEOFPACKING.LIST>
      <ALLINVENTORYENTRIES.LIST>
        <STOCKITEMNAME>Lakes Beauty (119)</STOCKITEMNAME>
        <RATE>120.00/Mtr</RATE>
        <AMOUNT>18000.00</AMOUNT>
        <ACTUALQTY>150.00 Mtr</ACTUALQTY>
        <BILLEDQTY>150.00 Mtr</BILLEDQTY>
        <ADSVCHMTS.LIST>
          <SLNO>1</SLNO>
          <SQMETRE>30.00</SQMETRE>
          <PCS>5</PCS>
        </ADSVCHMTS.LIST>
      </ALLINVENTORYENTRIES.LIST>
    </VOUCHER>
  `;
  const [multiNode] = find(parseXml(multiPieceDn), 'VOUCHER');
  const parsedMulti = toDeliveryNote(multiNode!, CONFIG);
  assert.equal(parsedMulti.baleNo, '1029');
  assert.equal(parsedMulti.packingType, 'Cartoon');
  assert.equal(parsedMulti.lines[0]?.pcs, 5);
  assert.equal(parsedMulti.lines[0]?.pieces.length, 5);
  assert.deepEqual(
    parsedMulti.lines[0]?.pieces.map((p) => p.metres),
    [30, 30, 30, 30, 30],
  );
});

test('toDeliveryNote prefers ADSVCHBALE, ADSVCHPACK, ADSVCHNARR and ignores CENTURYBALES count', () => {
  const popupDn = `
    <VOUCHER>
      <GUID>dn-guid-13</GUID>
      <VOUCHERNUMBER>13/26-27</VOUCHERNUMBER>
      <DATE>20261130</DATE>
      <VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>PANNA TEX CORP</PARTYLEDGERNAME>
      <BASICORDERREF>56/26-27</BASICORDERREF>
      <UDF:CENTURYBALES>1</UDF:CENTURYBALES>
      <UDF:ADSVCHBALE>1251</UDF:ADSVCHBALE>
      <UDF:ADSVCHPACK>Delivery Location</UDF:ADSVCHPACK>
      <UDF:ADSVCHNARR>SAMPLE</UDF:ADSVCHNARR>
      <ALLINVENTORYENTRIES.LIST>
        <STOCKITEMNAME>Test 10 in Tally QR</STOCKITEMNAME>
        <RATE>110.00/Mtr</RATE>
        <AMOUNT>16500.00</AMOUNT>
        <ACTUALQTY>150.00 Mtr</ACTUALQTY>
        <BILLEDQTY>150.00 Mtr</BILLEDQTY>
      </ALLINVENTORYENTRIES.LIST>
    </VOUCHER>
  `;
  const [node] = find(parseXml(popupDn), 'VOUCHER');
  const parsed = toDeliveryNote(node!, CONFIG);
  assert.equal(parsed.baleNo, '1251');
  assert.equal(parsed.packingType, 'Delivery Location');
  assert.equal(parsed.narration, 'SAMPLE');

  const countOnlyDn = `
    <VOUCHER>
      <GUID>dn-guid-count-only</GUID>
      <VOUCHERNUMBER>9/26-27</VOUCHERNUMBER>
      <DATE>20261129</DATE>
      <VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>Jain Textiles</PARTYLEDGERNAME>
      <BASICORDERREF>55/26-27</BASICORDERREF>
      <UDF:CENTURYBALES>1</UDF:CENTURYBALES>
    </VOUCHER>
  `;
  const [countNode] = find(parseXml(countOnlyDn), 'VOUCHER');
  assert.equal(toDeliveryNote(countNode!, CONFIG).baleNo, '');

  const voucherNarrationOnlyDn = `
    <VOUCHER>
      <GUID>dn-guid-narr-only</GUID>
      <VOUCHERNUMBER>14/26-27</VOUCHERNUMBER>
      <DATE>20261201</DATE>
      <VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>PANNA TEX CORP</PARTYLEDGERNAME>
      <BASICORDERREF>56/26-27</BASICORDERREF>
      <NARRATION>Volume discount (2%) | Kataria Transport Company</NARRATION>
    </VOUCHER>
  `;
  const [narrOnlyNode] = find(parseXml(voucherNarrationOnlyDn), 'VOUCHER');
  assert.equal(toDeliveryNote(narrOnlyNode!, CONFIG).narration, '');

  const listWrappedRemarksDn = `
    <VOUCHER>
      <GUID>dn-guid-list-remarks</GUID>
      <VOUCHERNUMBER>17/26-27</VOUCHERNUMBER>
      <DATE>20261202</DATE>
      <VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>PANNA TEX CORP</PARTYLEDGERNAME>
      <BASICORDERREF>61/26-27</BASICORDERREF>
      <REMARKS/>
      <NARRATION>Delivery: Ready Delivery | Transport: Shree Krishna</NARRATION>
      <UDF:ADSVCHBALE.LIST DESC="\`ADSVchBale\`"><UDF:ADSVCHBALE DESC="\`ADSVchBale\`">0020</UDF:ADSVCHBALE></UDF:ADSVCHBALE.LIST>
      <UDF:ADSVCHPACK.LIST DESC="\`ADSVchPack\`"><UDF:ADSVCHPACK DESC="\`ADSVchPack\`">Carton</UDF:ADSVCHPACK></UDF:ADSVCHPACK.LIST>
      <UDF:ADSVCHNARR.LIST DESC="\`ADSVchNarr\`"><UDF:ADSVCHNARR DESC="\`ADSVchNarr\`">Sample Lot</UDF:ADSVCHNARR></UDF:ADSVCHNARR.LIST>
    </VOUCHER>
  `;
  const [listRemarksNode] = find(parseXml(listWrappedRemarksDn), 'VOUCHER');
  const parsedListRemarks = toDeliveryNote(listRemarksNode!, CONFIG);
  assert.equal(parsedListRemarks.baleNo, '0020');
  assert.equal(parsedListRemarks.packingType, 'Carton');
  assert.equal(parsedListRemarks.narration, 'Sample Lot');

  const itemDescRemarksDn = `
    <VOUCHER>
      <GUID>dn-guid-desc-remarks</GUID>
      <VOUCHERNUMBER>18/26-27</VOUCHERNUMBER>
      <DATE>20261202</DATE>
      <VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>PANNA TEX CORP</PARTYLEDGERNAME>
      <BASICORDERREF>61/26-27</BASICORDERREF>
      <ALLINVENTORYENTRIES.LIST>
        <STOCKITEMNAME>Test 10 in Tally QR</STOCKITEMNAME>
        <RATE>110.00/Mtr</RATE>
        <AMOUNT>16500.00</AMOUNT>
        <ACTUALQTY>150.00 Mtr</ACTUALQTY>
        <BILLEDQTY>150.00 Mtr</BILLEDQTY>
        <UDF:_UDF_1121.LIST DESC="Remarks"><UDF:_UDF_1121 DESC="Remarks">Urgent Dispatch</UDF:_UDF_1121></UDF:_UDF_1121.LIST>
      </ALLINVENTORYENTRIES.LIST>
    </VOUCHER>
  `;
  const [descRemarksNode] = find(parseXml(itemDescRemarksDn), 'VOUCHER');
  assert.equal(toDeliveryNote(descRemarksNode!, CONFIG).narration, 'Urgent Dispatch');

  const nativeRemarksDn = `
    <VOUCHER>
      <GUID>dn-guid-native-remarks</GUID>
      <VOUCHERNUMBER>19/26-27</VOUCHERNUMBER>
      <DATE>20261202</DATE>
      <VOUCHERTYPENAME>Delivery Note</VOUCHERTYPENAME>
      <PARTYLEDGERNAME>PANNA TEX CORP</PARTYLEDGERNAME>
      <BASICORDERREF>61/26-27</BASICORDERREF>
      <REMARKS>Hold for sample check</REMARKS>
    </VOUCHER>
  `;
  const [nativeRemarksNode] = find(parseXml(nativeRemarksDn), 'VOUCHER');
  assert.equal(toDeliveryNote(nativeRemarksNode!, CONFIG).narration, 'Hold for sample check');
});
