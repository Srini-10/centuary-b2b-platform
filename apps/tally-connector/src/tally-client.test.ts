import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  LEDGER_FETCH,
  periodSlices,
  stockHsnByName,
  TallyClient,
  toInvoice,
  toLedger,
  toReceipt,
  toSalesOrder,
  toStock,
  toStockMaster,
  vouchersIn,
} from './tally-client.ts';
import { find, parseXml } from './xml.ts';

const ledgers = { cgst: 'cgst', sgst: 'sgst|utgst', igst: 'igst', discount: 'discount', roundOff: 'round' };
const config = { orderRef: 'ORD-\\d+', ledgers };
const financial = { orderRef: '\\d+/\\d{2}-\\d{2}', ledgers };
const voucher = (body: string) => find(parseXml(`<ENVELOPE><VOUCHER>${body}</VOUCHER></ENVELOPE>`), 'VOUCHER')[0]!;

describe('An invoice read from Tally', () => {
  it('carries the goods it bills, so an invoice raised without a Sales Order becomes an order with its real lines', () => {
    const invoice = toInvoice(
      voucher(
        '<GUID>inv-1</GUID><VOUCHERNUMBER>INV-12</VOUCHERNUMBER><DATE>20261014</DATE><PARTYLEDGERNAME>Jain Textiles</PARTYLEDGERNAME>' +
          '<ALLINVENTORYENTRIES.LIST><STOCKITEMNAME>Prince-91 (P)</STOCKITEMNAME><BILLEDQTY>120.00 Mtr</BILLEDQTY><RATE>85.00/Mtr</RATE><AMOUNT>10200</AMOUNT></ALLINVENTORYENTRIES.LIST>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Jain Textiles</LEDGERNAME><ISPARTYLEDGER>Yes</ISPARTYLEDGER><AMOUNT>-10710</AMOUNT></ALLLEDGERENTRIES.LIST>',
      ),
      { ...config, apiUrl: '', key: '', tallyUrl: '' },
    );
    assert.deepEqual(invoice.lines, [{ item: 'Prince-91 (P)', qty: 120, unit: 'Mtr', rate: 85, amount: 10200 }]);
    assert.equal(invoice.total, 10710);
  });

  it('includes Optional PROFORMA vouchers while ignoring Optional Sales vouchers', () => {
    const xml =
      '<ENVELOPE>' +
      '<VOUCHER><GUID>pf-opt</GUID><VOUCHERNUMBER>PF-10</VOUCHERNUMBER><VOUCHERTYPENAME>PROFORMA</VOUCHERTYPENAME><ISOPTIONAL>Yes</ISOPTIONAL></VOUCHER>' +
      '<VOUCHER><GUID>sales-opt</GUID><VOUCHERNUMBER>99</VOUCHERNUMBER><VOUCHERTYPENAME>Sales</VOUCHERTYPENAME><ISOPTIONAL>Yes</ISOPTIONAL></VOUCHER>' +
      '<VOUCHER><GUID>sales-real</GUID><VOUCHERNUMBER>817/26-27</VOUCHERNUMBER><VOUCHERTYPENAME>Sales</VOUCHERTYPENAME><ISOPTIONAL>No</ISOPTIONAL></VOUCHER>' +
      '</ENVELOPE>';
    assert.deepEqual(
      vouchersIn(xml, false).map((n) => n),
      vouchersIn(xml, false),
    );
    assert.equal(vouchersIn(xml, false).length, 1);
    assert.equal(vouchersIn(xml, true).length, 2);
  });

  it('mirrors e-Invoice IRN/QR, e-Way Bill, Bale/PCS/HSN, verbatim offer ledgers and Round Off +/-', () => {
    const node = voucher(
      '<GUID>inv-817</GUID><VOUCHERNUMBER>817/26-27</VOUCHERNUMBER><VOUCHERTYPENAME>Sales</VOUCHERTYPENAME><DATE>20261202</DATE>' +
        '<PARTYLEDGERNAME>Raghuveer Saran Vinod Kumar</PARTYLEDGERNAME><PARTYGSTIN>09AAQFR8709R1ZY</PARTYGSTIN>' +
        '<BASICORDERREF>625/26-27</BASICORDERREF><ORDERDATE>20261202</ORDERDATE>' +
        '<BASICSHIPDOCUMENTNO>225/26-27</BASICSHIPDOCUMENTNO><DELIVERYNOTEDATE>20261202</DELIVERYNOTEDATE>' +
        '<BASICSHIPPEDBY>South India Transport Corpn.</BASICSHIPPEDBY><BASICFINALDESTINATION>Bareilly</BASICFINALDESTINATION>' +
        '<BASICDUEDATEOFPYMT>WITH IN 45 DAYS</BASICDUEDATEOFPYMT>' +
        '<EICHECKPOST>Shree Shyam Textile Agencies -Bareilly</EICHECKPOST>' +
        '<IRN>850121ab779ae127a8157f88ec9465292299dc5030e6ed1f8d7790983a692469</IRN>' +
        '<IRNACKNO>152628104263831</IRNACKNO><IRNACKDATE>20261202</IRNACKDATE>' +
        '<IRNQRCODE>eyJhbGciOiJSUzI1NiJ9.payload</IRNQRCODE>' +
        '<EWAYBILLDETAILS.LIST><BILLNUMBER>522115777153</BILLNUMBER></EWAYBILLDETAILS.LIST>' +
        '<ALLINVENTORYENTRIES.LIST><STOCKITEMNAME>Tejas (155)</STOCKITEMNAME><BILLEDQTY>219.25 Mtrs</BILLEDQTY><RATE>149.75/Mtrs</RATE><AMOUNT>32832.69</AMOUNT>' +
        '<HSNCODE>530911</HSNCODE><BATCHALLOCATIONS.LIST><BATCHNAME>1048</BATCHNAME><ORDERNO>625/26-27</ORDERNO><ACTUALQTY>10 Pcs</ACTUALQTY></BATCHALLOCATIONS.LIST></ALLINVENTORYENTRIES.LIST>' +
        '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Raghuveer Saran Vinod Kumar</LEDGERNAME><ISPARTYLEDGER>Yes</ISPARTYLEDGER><AMOUNT>-34474.00</AMOUNT></ALLLEDGERENTRIES.LIST>' +
        '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Deepavali Special Offer : Less</LEDGERNAME><AMOUNT>-1595.00</AMOUNT></ALLLEDGERENTRIES.LIST>' +
        '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Cash Discount : LESS</LEDGERNAME><BASICRATEOFINVOICETAX.LIST><RATE>-3</RATE></BASICRATEOFINVOICETAX.LIST><AMOUNT>-2704.56</AMOUNT></ALLLEDGERENTRIES.LIST>' +
        '<ALLLEDGERENTRIES.LIST><LEDGERNAME>IGST Output</LEDGERNAME><AMOUNT>1641.63</AMOUNT></ALLLEDGERENTRIES.LIST>' +
        '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Round Off +/-</LEDGERNAME><AMOUNT>-0.32</AMOUNT></ALLLEDGERENTRIES.LIST>',
    );
    const inv = toInvoice(node, { ...financial, apiUrl: '', key: '', tallyUrl: '' });
    assert.equal(Boolean(inv.isProforma), false);
    const pfInv = toInvoice(
      voucher('<GUID>pf-817</GUID><VOUCHERNUMBER>PF-1</VOUCHERNUMBER><VOUCHERTYPENAME>PROFORMA</VOUCHERTYPENAME><ISOPTIONAL>Yes</ISOPTIONAL><DATE>20261017</DATE><PARTYLEDGERNAME>Roop Chand Lalji</PARTYLEDGERNAME>'),
      { ...financial, apiUrl: '', key: '', tallyUrl: '' },
    );
    assert.equal(pfInv.isProforma, true);
    assert.equal(inv.eWayBillNo, '522115777153');
    assert.equal(inv.deliveryNote, '225/26-27');
    assert.equal(inv.baleNo, '1048');
    assert.equal(inv.agentName, 'Shree Shyam Textile Agencies -Bareilly');
    assert.equal(inv.paymentTerms, 'WITH IN 45 DAYS');
    assert.equal(inv.irn, '850121ab779ae127a8157f88ec9465292299dc5030e6ed1f8d7790983a692469');
    assert.equal(inv.ackNo, '152628104263831');
    assert.equal(inv.ackDate, '2026-12-02');
    assert.equal(inv.qrCode, 'eyJhbGciOiJSUzI1NiJ9.payload');
    assert.equal(inv.roundOff, -0.32);
    assert.deepEqual(inv.lines, [
      { item: 'Tejas (155)', qty: 219.25, unit: 'Mtrs', rate: 149.75, amount: 32832.69, bale: '1048', pieces: '10', hsn: '530911' },
    ]);
    assert.deepEqual(inv.ledgerRows, [
      { label: 'Deepavali Special Offer : Less', pct: 0, amount: -1595, kind: 'discount' },
      { label: 'Cash Discount : LESS', pct: -3, amount: -2704.56, kind: 'discount' },
      { label: 'IGST Output', pct: 0, amount: 1641.63, kind: 'tax' },
      { label: 'Round Off +/-', pct: 0, amount: -0.32, kind: 'roundOff' },
    ]);
  });
});

describe('Sales Order read back from Tally', () => {
  it('carries the Dispatch Details Tally holds, so an edit there reaches the platform', () => {
    const so = toSalesOrder(
      voucher(
        '<GUID>85a941fa-00000011</GUID><VOUCHERNUMBER>11</VOUCHERNUMBER><DATE>20261014</DATE><PARTYLEDGERNAME>Jain Textiles</PARTYLEDGERNAME>' +
          '<BASICSHIPPEDBY>KPN Travels &amp; Co</BASICSHIPPEDBY><BASICFINALDESTINATION>Godown, Salem</BASICFINALDESTINATION><EICHECKPOST>Jinesh Jain</EICHECKPOST>' +
          '<REFERENCE>ORD-8</REFERENCE><AMOUNT>25200</AMOUNT>',
      ),
      config,
    );
    assert.equal(so.party, 'Jain Textiles');
    assert.equal(so.transporter, 'KPN Travels & Co');
    assert.equal(so.deliveryPlace, 'Godown, Salem');
    assert.equal(so.agent, 'Jinesh Jain');
    assert.equal(so.orderRef, 'ORD-8');
    // Other References is a reference, not the order's number: only Tally's Order No. field is taken as one.
    assert.equal(so.orderNo, '');
  });

  it("reads the voucher's own Order No. apart from the number Tally gave the voucher", () => {
    const so = toSalesOrder(
      voucher(
        '<GUID>g-3</GUID><VOUCHERNUMBER>9/26-27</VOUCHERNUMBER><DATE>20261014</DATE><PARTYLEDGERNAME>Jain Textiles</PARTYLEDGERNAME>' +
          '<BASICORDERREF>12/26-27</BASICORDERREF><REFERENCE>12/26-27</REFERENCE>',
      ),
      { orderRef: '\\d+/\\d{2}-\\d{2}', ledgers },
    );
    assert.equal(so.number, '9/26-27');
    assert.equal(so.orderNo, '12/26-27');
    // An order renumbered in Tally while its reference still carries the number the app pushed: the Order No. wins.
    const moved = toSalesOrder(
      voucher(
        '<GUID>g-5</GUID><VOUCHERNUMBER>11/26-27</VOUCHERNUMBER><DATE>20261028</DATE><PARTYLEDGERNAME>Tirupur Knit Fashions</PARTYLEDGERNAME>' +
          '<BASICORDERREF>12/26-27</BASICORDERREF><REFERENCE>13/26-27</REFERENCE>',
      ),
      { apiUrl: '', key: '', tallyUrl: '', ...financial },
    );
    assert.equal(moved.orderNo, '12/26-27');
    assert.equal(moved.orderRef, '12/26-27');
    // With no Order No. on the voucher, the voucher number only matches; it is never taken as the order's own number.
    const bare = toSalesOrder(
      voucher(
        '<GUID>g-4</GUID><VOUCHERNUMBER>9/26-27</VOUCHERNUMBER><DATE>20261014</DATE><PARTYLEDGERNAME>Jain Textiles</PARTYLEDGERNAME>',
      ),
      { apiUrl: '', key: '', tallyUrl: '', ...financial },
    );
    assert.equal(bare.orderRef, '9/26-27');
    assert.equal(bare.orderNo, '');
  });

  it('reads the discount and tax rows the office typed on the voucher, so an imported order shows Tally amounts', () => {
    const so = toSalesOrder(
      voucher(
        '<GUID>g-6</GUID><VOUCHERNUMBER>3/24-25</VOUCHERNUMBER><DATE>20240815</DATE><PARTYLEDGERNAME>Jain Textiles</PARTYLEDGERNAME><BASICORDERREF>3/24-25</BASICORDERREF>' +
          '<ALLINVENTORYENTRIES.LIST><STOCKITEMNAME>RCY COTTON 20S</STOCKITEMNAME><BILLEDQTY>100 Mtr</BILLEDQTY><RATE>100</RATE><AMOUNT>10000</AMOUNT></ALLINVENTORYENTRIES.LIST>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Jain Textiles</LEDGERNAME><ISPARTYLEDGER>Yes</ISPARTYLEDGER><AMOUNT>10900</AMOUNT></ALLLEDGERENTRIES.LIST>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Discount</LEDGERNAME><AMOUNT>(-)1000</AMOUNT></ALLLEDGERENTRIES.LIST>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>CGST</LEDGERNAME><AMOUNT>450</AMOUNT></ALLLEDGERENTRIES.LIST>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>SGST</LEDGERNAME><AMOUNT>450</AMOUNT></ALLLEDGERENTRIES.LIST>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Rounding Off</LEDGERNAME><AMOUNT>2</AMOUNT></ALLLEDGERENTRIES.LIST>',
      ),
      { apiUrl: '', key: '', tallyUrl: '', ...financial },
    );
    assert.equal(so.lines.length, 1);
    assert.equal(so.discount, 1000);
    assert.equal(so.cgst, 450);
    assert.equal(so.sgst, 450);
    assert.equal(so.igst, 0);
  });

  it('treats the sales ledger the goods are booked to as goods, not as a charge', () => {
    const so = toSalesOrder(
      voucher(
        '<GUID>g-7</GUID><VOUCHERNUMBER>4/24-25</VOUCHERNUMBER><DATE>20240902</DATE><PARTYLEDGERNAME>KVR Garments</PARTYLEDGERNAME>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>KVR Garments</LEDGERNAME><ISPARTYLEDGER>Yes</ISPARTYLEDGER><AMOUNT>5000</AMOUNT></ALLLEDGERENTRIES.LIST>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Sales A/c</LEDGERNAME><AMOUNT>(-)5000</AMOUNT></ALLLEDGERENTRIES.LIST>',
      ),
      { apiUrl: '', key: '', tallyUrl: '', ...financial },
    );
    assert.equal(so.discount, 0);
    assert.equal(so.cgst, 0);
    assert.equal(so.sgst, 0);
    assert.equal(so.igst, 0);
  });

  it('falls back to BASICAGENTNAME and leaves dispatch details Tally never filled', () => {
    const so = toSalesOrder(
      voucher(
        '<GUID>g-2</GUID><VOUCHERNUMBER>12</VOUCHERNUMBER><DATE>20261014</DATE><PARTYLEDGERNAME>KVR Garments</PARTYLEDGERNAME><BASICAGENTNAME>Ravi</BASICAGENTNAME><REFERENCE>ORD-9</REFERENCE>',
      ),
      config,
    );
    assert.equal(so.agent, 'Ravi');
    assert.equal(so.transporter, '');
    assert.equal(so.deliveryPlace, '');
  });
});

describe('Reading a company history', () => {
  const now = Date.UTC(2026, 9, 29);
  const until = now + 366 * 86_400_000;

  it('slices the books from their first day into one year of vouchers each', () => {
    const slices = periodSlices('2019-04-01', now);
    assert.equal(slices[0]!.from, '2019-04-01');
    // Tally's period includes both its dates, so each slice ends the day before the next begins: nothing is read twice or missed.
    for (const [index, slice] of slices.entries())
      if (index)
        assert.equal(slice.from, new Date(slices[index - 1]!.to.getTime() + 86_400_000).toISOString().slice(0, 10));
    assert.equal(slices.at(-1)!.to.getTime(), until);
    assert.ok(slices.length > 7, 'seven years of books must be read year by year');
  });

  it('slices a current-year window only where it crosses into the post-dated horizon', () => {
    assert.deepEqual(periodSlices('2026-10-01', now), [
      { from: '2026-10-01', to: new Date(Date.UTC(2027, 8, 30)) },
      { from: '2027-10-01', to: new Date(until) },
    ]);
  });

  it('passes an unreadable start date through as one slice', () => {
    assert.deepEqual(periodSlices('whenever', now), [{ from: 'whenever', to: new Date(until) }]);
  });
});

describe('A party ledger read from Tally', () => {
  const ledger = (body: string) => find(parseXml(`<ENVELOPE><LEDGER>${body}</LEDGER></ENVELOPE>`), 'LEDGER')[0]!;
  const identity =
    '<GUID>f33900b5-0000016d</GUID><MASTERID>1103</MASTERID><ALTERID>1103</ALTERID><NAME>Interstate Party</NAME><PARENT>D.D</PARENT>';
  const mailing = (body: string) =>
    ledger(
      `${identity}<LEDMAILINGDETAILS.LIST><APPLICABLEFROM>20260401</APPLICABLEFROM><MAILINGNAME>Interstate Party</MAILINGNAME>${body}</LEDMAILINGDETAILS.LIST>`,
    );

  it('takes Delivery Place and Transport Name from Mailing Details, not the address lines', () => {
    const party = mailing(
      '<ADDRESS.LIST TYPE="String"><ADDRESS>19, Dnojnnvdojnv, Bangalore – 560078</ADDRESS></ADDRESS.LIST>' +
        '<STATE>Karnataka</STATE><COUNTRY>India</COUNTRY><PINCODE>560078</PINCODE>' +
        '<DELIVERYPLACE>Delivery Location</DELIVERYPLACE><TRANSPORTNAME>Kataria Transport Compnay</TRANSPORTNAME>',
    );
    const read = toLedger(party);
    assert.equal(read.deliveryPlace, 'Delivery Location');
    assert.equal(read.transportName, 'Kataria Transport Compnay');
    assert.deepEqual(read.address, ['19, Dnojnnvdojnv, Bangalore – 560078']);
  });

  it('reads the same two fields when the books keep them as user-defined fields', () => {
    const read = toLedger(
      mailing(
        '<UDF:DELIVERYPLACE>Delivery Location</UDF:DELIVERYPLACE><UDF:TRANSPORTERNAME>Kataria Transport Compnay</UDF:TRANSPORTERNAME>',
      ),
    );
    assert.equal(read.deliveryPlace, 'Delivery Location');
    assert.equal(read.transportName, 'Kataria Transport Compnay');
  });

  it('reads them from the ledger itself when Mailing Details holds neither, keeping them for a later read', () => {
    const read = toLedger(
      ledger(
        `${identity}<ADDRESS.LIST TYPE="String"><ADDRESS>19, Dnojnnvdojnv, Bangalore – 560078</ADDRESS></ADDRESS.LIST>` +
          '<UDF:DELIVERYPLACE>Delivery Location</UDF:DELIVERYPLACE><UDF:TRANSPORTNAME>Kataria Transport Compnay</UDF:TRANSPORTNAME>',
      ),
    );
    assert.equal(read.deliveryPlace, 'Delivery Location');
    assert.equal(read.transportName, 'Kataria Transport Compnay');
    assert.deepEqual(read.mailing, {
      'UDF:DELIVERYPLACE': 'Delivery Location',
      'UDF:TRANSPORTNAME': 'Kataria Transport Compnay',
    });
  });

  it('prefers Mailing Details when the ledger holds both', () => {
    const read = toLedger(
      ledger(
        `${identity}<UDF:DELIVERYPLACE>Elsewhere</UDF:DELIVERYPLACE><TRANSPORTNAME>Some Other Transport</TRANSPORTNAME>` +
          '<LEDMAILINGDETAILS.LIST><MAILINGNAME>Interstate Party</MAILINGNAME><DELIVERYPLACE>Delivery Location</DELIVERYPLACE><TRANSPORTNAME>Kataria Transport Compnay</TRANSPORTNAME></LEDMAILINGDETAILS.LIST>',
      ),
    );
    assert.equal(read.deliveryPlace, 'Delivery Location');
    assert.equal(read.transportName, 'Kataria Transport Compnay');
  });

  it('asks Tally for both fields at the ledger level too, or they could never come back', () => {
    const fetched = LEDGER_FETCH.split(',').map((field) => field.trim());
    for (const tag of ['DELIVERYPLACE', 'UDF:DELIVERYPLACE', 'TRANSPORTNAME', 'UDF:TRANSPORTERNAME']) {
      assert.ok(fetched.includes(tag), `${tag} is asked for`);
    }
  });

  it('leaves both undefined when the ledger carries neither, and keeps every mailing value for a later read', () => {
    const read = toLedger(mailing('<STATE>Karnataka</STATE><PINCODE>560078</PINCODE>'));
    assert.equal(read.deliveryPlace, undefined);
    assert.equal(read.transportName, undefined);
    assert.deepEqual(read.mailing, { MAILINGNAME: 'Interstate Party', STATE: 'Karnataka', PINCODE: '560078' });
  });

  it('never mistakes the address for the delivery place when the ledger has no Mailing Details block', () => {
    const node = find(
      parseXml(
        '<ENVELOPE><LEDGER><GUID>g1</GUID><NAME>Jain Textiles</NAME><ADDRESS.LIST TYPE="String"><ADDRESS>12 Mill Road, Salem</ADDRESS></ADDRESS.LIST></LEDGER></ENVELOPE>',
      ),
      'LEDGER',
    )[0]!;
    const read = toLedger(node);
    assert.equal(read.deliveryPlace, undefined);
    assert.equal(read.transportName, undefined);
    assert.deepEqual(read.address, ['12 Mill Road, Salem']);
  });

  it('reports empty strings (not undefined) when tags are present but empty', () => {
    const read = toLedger(
      mailing('<STATE>Karnataka</STATE><DELIVERYPLACE></DELIVERYPLACE><TRANSPORTNAME></TRANSPORTNAME>'),
    );
    assert.equal(read.deliveryPlace, '');
    assert.equal(read.transportName, '');
  });

  it('reports set values when tags are present with content', () => {
    const read = toLedger(
      mailing('<DELIVERYPLACE>Erode</DELIVERYPLACE><TRANSPORTNAME>Kataria Transport Company</TRANSPORTNAME>'),
    );
    assert.equal(read.deliveryPlace, 'Erode');
    assert.equal(read.transportName, 'Kataria Transport Company');
  });

  it('reads UDF:LEDTRANSPORT and UDF:LEDDELIVERYPLACE from List of Accounts ledger XML', () => {
    const node = find(
      parseXml(
        '<ENVELOPE><LEDGER><GUID>g2</GUID><NAME>PANNA TEX CORP</NAME><PARENT>Sundry Debtors</PARENT><UDF:LEDTRANSPORT>Shree Krishna Trans Solutions Private Limited</UDF:LEDTRANSPORT><UDF:LEDDELIVERYPLACE>Erode</UDF:LEDDELIVERYPLACE></LEDGER></ENVELOPE>',
      ),
      'LEDGER',
    )[0]!;
    const read = toLedger(node);
    assert.equal(read.transportName, 'Shree Krishna Trans Solutions Private Limited');
    assert.equal(read.deliveryPlace, 'Erode');
  });
});

describe('The ledger request Tally is sent', () => {
  it('uses List of Accounts Data report with UDF namespace so Tally returns UDF fields', async () => {
    const sent: string[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      sent.push(String(init?.body ?? ''));
      return new Response('<ENVELOPE></ENVELOPE>');
    }) as typeof fetch;
    try {
      await new TallyClient('http://127.0.0.1:9000', 'Century Clothing Demo').ledgers(0);
    } finally {
      globalThis.fetch = original;
    }
    const request = sent[0] ?? '';
    // Must declare UDF namespace so Tally returns UDF:LEDTRANSPORT / UDF:LEDDELIVERYPLACE
    assert.match(request, /<ENVELOPE xmlns:UDF="TallyUDF">/);
    // Must use Data report "List of Accounts" (Collection API does not return UDFs)
    assert.match(request, /List of Accounts/);
    assert.match(request, /SVACCOUNTTYPE/);
  });
});

describe('Stock item read back from Tally', () => {
  const master = (body: string) =>
    find(parseXml(`<ENVELOPE><STOCKITEM>${body}</STOCKITEM></ENVELOPE>`), 'STOCKITEM')[0]!;
  const identity = '<GUID>91aa0000-00000001</GUID><MASTERID>2</MASTERID><ALTERID>20</ALTERID>';

  it("takes the Sort No. and Dimension for the platform, leaving the accountant's Part No. in its own field", () => {
    const item = toStockMaster(
      master(
        `${identity}<NAME>Prince-91 (P)</NAME><PARTNO>PR-0007</PARTNO><SORTNO>S-17</SORTNO><DIMENSION>91</DIMENSION><PARENT>Cotton</PARENT>`,
      ),
    );
    assert.equal(item.sortNo, 'S-17');
    assert.equal(item.width, '91');
    assert.equal(item.partNo, 'PR-0007');
  });

  it('leaves the Sort No. and Dimension blank when Tally holds none', () => {
    const item = toStockMaster(master(`${identity}<NAME>Prince-91 (P)</NAME><PARTNO>PR-0007</PARTNO>`));
    assert.equal(item.sortNo, '');
    assert.equal(item.width, '');
  });

  it('reads them under whichever name the item carries them, plain or user-defined', () => {
    const item = toStockMaster(
      master(`${identity}<NAME>Prince-91 (P)</NAME><SORTNUMBER>00001</SORTNUMBER><UDF:DIMENSION>145</UDF:DIMENSION>`),
    );
    assert.equal(item.sortNo, '00001');
    assert.equal(item.width, '145');
  });

  it('reports every value under the names the platform asked for, so a new name needs no new connector', () => {
    const item = toStockMaster(
      master(`${identity}<NAME>Prince-91 (P)</NAME><SORTNO>S-17</SORTNO><UDF:CZSORT>00042</UDF:CZSORT>`),
      ['SORTNO', 'UDF:CZSORT', 'UDF:NOTHERE'],
    );
    assert.deepEqual(item.fields, { SORTNO: 'S-17', 'UDF:CZSORT': '00042' });
  });

  it('reads the Re-order Level, which the platform shows as the Stock benchmark', () => {
    assert.equal(
      toStockMaster(master(`${identity}<NAME>Prince-91 (P)</NAME><REORDERLEVEL>1200</REORDERLEVEL>`)).reorder,
      '1200',
    );
    assert.equal(
      toStockMaster(
        master(
          `${identity}<NAME>Prince-91 (P)</NAME><REORDERBASE.LIST><REORDERLEVEL>800.00 Mtrs</REORDERLEVEL></REORDERBASE.LIST>`,
        ),
      ).reorder,
      '800.00 Mtrs',
    );
    assert.equal(toStockMaster(master(`${identity}<NAME>Prince-91 (P)</NAME>`)).reorder, '');
  });

  it('reads opening rate as a price when no price list is configured', () => {
    const item = toStockMaster(master(`${identity}<NAME>Prince-91 (P)</NAME><OPENINGRATE>101.50/Mtrs</OPENINGRATE>`));
    assert.deepEqual(item.prices, [{ level: '', rate: 101.5, unit: 'Mtrs', from: 0, to: 0, date: '' }]);
  });

  it("sends the item's GUID with its closing balance, so the platform matches the product it linked", () => {
    const item = toStock(
      master(
        `${identity}<NAME>Prince-91 (P)</NAME><PARTNO>PR-0007</PARTNO><CLOSINGBALANCE>1,250.00 Mtr</CLOSINGBALANCE>`,
      ),
    );
    assert.equal(item.guid, '91aa0000-00000001');
    assert.deepEqual(item.names, ['Prince-91 (P)', 'PR-0007']);
  });
});

describe('Receipt lookup after post', () => {
  it('starts from the 1st of the month so Tally Educational Mode receipts dated 1st are still found', async () => {
    const sent: string[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      sent.push(String(init?.body ?? ''));
      return new Response(
        '<ENVELOPE><VOUCHER><GUID>rcpt-1</GUID><VOUCHERNUMBER>5</VOUCHERNUMBER><NARRATION>Bank Transfer testing number — recorded in the platform</NARRATION><ALLLEDGERENTRIES.LIST><BILLALLOCATIONS.LIST><AMOUNT>34650.00</AMOUNT></BILLALLOCATIONS.LIST></ALLLEDGERENTRIES.LIST></VOUCHER></ENVELOPE>',
      );
    }) as typeof fetch;
    try {
      const found = await new TallyClient('http://127.0.0.1:9000', 'Century Clothing Demo').receiptFor(
        'testing number',
        '2026-12-03',
        34650,
      );
      assert.ok(found);
      assert.match(sent[0] ?? '', /<SVFROMDATE>20261201<\/SVFROMDATE>/);
    } finally {
      globalThis.fetch = original;
    }
  });

  it('falls back to CzTaxUnits and CZADDRESS when Company collection omits GSTIN and ADDRESS.LIST', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      const body = String(init?.body ?? '');
      if (body.includes('CzCompanies')) {
        return new Response(
          '<ENVELOPE><COMPANY><NAME>Centuary Processiing Mill (India) Pvt. Ltd.</NAME><GUID>co-2</GUID>' +
            '<BASICCOMPANYFORMALNAME>Centuary Processiing Mill (India) Pvt. Ltd.</BASICCOMPANYFORMALNAME>' +
            '<CZADDRESS>19 Thirunagar Colony, Erode - 638003</CZADDRESS><STATENAME>Tamil Nadu</STATENAME></COMPANY></ENVELOPE>',
        );
      }
      if (body.includes('CzTaxUnits')) {
        return new Response(
          '<ENVELOPE><TAXUNIT NAME="Default Tax Unit"><GSTIN>33AACCC6966G1ZM</GSTIN></TAXUNIT></ENVELOPE>',
        );
      }
      return new Response('<ENVELOPE></ENVELOPE>');
    }) as typeof fetch;
    try {
      const [co] = await new TallyClient('http://127.0.0.1:9000', '').companiesDetailed();
      assert.equal(co?.gstin, '33AACCC6966G1ZM');
      assert.deepEqual(co?.address, ['19 Thirunagar Colony', 'Erode - 638003']);
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe('Tally invoice mirror & company bank extraction', () => {
  it('drops Tally group placeholders from agentName, reads BASICSHIPPINGDATE, and captures discount pct', () => {
    const inv = toInvoice(
      voucher(
        '<GUID>inv-9</GUID><VOUCHERNUMBER>32/26-27</VOUCHERNUMBER><DATE>20261202</DATE><PARTYLEDGERNAME>KVR Garments</PARTYLEDGERNAME>' +
          '<AGENTNAME>Sundry Debtors</AGENTNAME>' +
          '<INVOICEDELNOTES.LIST><BASICSHIPPINGDATE>20261202</BASICSHIPPINGDATE><BASICSHIPDELIVERYNOTE>19/26-27</BASICSHIPDELIVERYNOTE></INVOICEDELNOTES.LIST>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>KVR Garments</LEDGERNAME><ISPARTYLEDGER>Yes</ISPARTYLEDGER><AMOUNT>-44003.00</AMOUNT></ALLLEDGERENTRIES.LIST>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Trade Discount</LEDGERNAME><RATEOFINVOICETAX>-3</RATEOFINVOICETAX><AMOUNT>-1294.20</AMOUNT></ALLLEDGERENTRIES.LIST>' +
          '<ALLINVENTORYENTRIES.LIST><STOCKITEMNAME>Test 11</STOCKITEMNAME><ACTUALQTY>240 Mtr</ACTUALQTY><RATE>111.00/Mtr</RATE><AMOUNT>26640.00</AMOUNT></ALLINVENTORYENTRIES.LIST>',
      ),
      { apiUrl: '', key: '', tallyUrl: '', ...financial },
    );
    assert.equal(inv.agentName, undefined);
    assert.equal(inv.deliveryNoteDate, '2026-12-02');
    assert.equal(inv.deliveryNote, '19/26-27');
    assert.equal(inv.ledgerRows?.[0]?.pct, -3);
  });

  it('keeps BILLOFLADINGNO in lr and leaves dispatchDocNo empty when BASICSHIPDOCUMENTNO is absent', () => {
    const inv = toInvoice(
      voucher(
        '<GUID>inv-lr</GUID><VOUCHERNUMBER>33/26-27</VOUCHERNUMBER><DATE>20261204</DATE><PARTYLEDGERNAME>Rajkrupa Textiles</PARTYLEDGERNAME>' +
          '<BILLOFLADINGNO>145869</BILLOFLADINGNO>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Rajkrupa Textiles</LEDGERNAME><ISPARTYLEDGER>Yes</ISPARTYLEDGER><AMOUNT>-16650.00</AMOUNT></ALLLEDGERENTRIES.LIST>',
      ),
      { apiUrl: '', key: '', tallyUrl: '', ...financial },
    );
    assert.equal(inv.lr, '145869');
    assert.equal(inv.dispatchDocNo, undefined);
  });

  it('fills missing voucher line HSN from StockItem HSNDETAILS.LIST/HSNCODE', () => {
    const stockNodes = find(
      parseXml(
        '<ENVELOPE><STOCKITEM NAME="Test 11"><HSNDETAILS.LIST><HSNCODE>52081110</HSNCODE></HSNDETAILS.LIST></STOCKITEM></ENVELOPE>',
      ),
      'STOCKITEM',
    );
    const hsnMap = stockHsnByName(stockNodes);
    const inv = toInvoice(
      voucher(
        '<GUID>inv-10</GUID><VOUCHERNUMBER>32/26-27</VOUCHERNUMBER><DATE>20261202</DATE><PARTYLEDGERNAME>KVR Garments</PARTYLEDGERNAME>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>KVR Garments</LEDGERNAME><ISPARTYLEDGER>Yes</ISPARTYLEDGER><AMOUNT>-26640.00</AMOUNT></ALLLEDGERENTRIES.LIST>' +
          '<ALLINVENTORYENTRIES.LIST><STOCKITEMNAME>Test 11</STOCKITEMNAME><ACTUALQTY>240 Mtr</ACTUALQTY><RATE>111.00/Mtr</RATE><AMOUNT>26640.00</AMOUNT></ALLINVENTORYENTRIES.LIST>',
      ),
      { apiUrl: '', key: '', tallyUrl: '', ...financial },
      hsnMap,
    );
    assert.equal(inv.lines[0]?.hsn, '52081110');
  });

  it('reads company GSTIN, address, UDYAM, and bank account details from TallyPrime collections', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      const body = String(init?.body ?? '');
      if (body.includes('CzCompanies')) {
        return new Response(
          '<ENVELOPE><COMPANY><NAME>Century Clothing Demo</NAME><GUID>co-1</GUID>' +
            '<BASICCOMPANYFORMALNAME>Century Clothing Demo</BASICCOMPANYFORMALNAME>' +
            '<ADDRESS.LIST><ADDRESS>19 Thirunagar Colony</ADDRESS><ADDRESS>Erode - 638003</ADDRESS></ADDRESS.LIST>' +
            '<STATENAME>Tamil Nadu</STATENAME><COMPANYGSTIN>33AACCC6966G1ZM</COMPANYGSTIN>' +
            '<UDYAMREGNUMBER>UDYAM-TN-07-0025051</UDYAMREGNUMBER></COMPANY></ENVELOPE>',
        );
      }
      return new Response(
        '<ENVELOPE><LEDGER NAME="HDFC Bank"><PARENT>Bank Accounts</PARENT>' +
          '<BANKINGCONFIGBANK>HDFC Bank</BANKINGCONFIGBANK><BANKACCOUNTNUMBER>50200086629041</BANKACCOUNTNUMBER>' +
          '<BANKBRANCHNAME>Cutchery Road-Erode</BANKBRANCHNAME><IFSCODE>HDFC0001589</IFSCODE></LEDGER></ENVELOPE>',
      );
    }) as typeof fetch;
    try {
      const [co] = await new TallyClient('http://127.0.0.1:9000', '').companiesDetailed();
      assert.equal(co?.gstin, '33AACCC6966G1ZM');
      assert.deepEqual(co?.address, ['19 Thirunagar Colony', 'Erode - 638003']);
      assert.equal(co?.udyam, 'UDYAM-TN-07-0025051');
      assert.deepEqual(co?.bank, {
        name: 'HDFC Bank',
        account: '50200086629041',
        branchIfsc: 'Cutchery Road-Erode & HDFC0001589',
      });
    } finally {
      globalThis.fetch = original;
    }
  });

  it('falls back to CzTaxUnits and CZADDRESS when Company collection omits GSTIN and ADDRESS.LIST', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      const body = String(init?.body ?? '');
      if (body.includes('CzCompanies')) {
        return new Response(
          '<ENVELOPE><COMPANY><NAME>Centuary Processiing Mill (India) Pvt. Ltd.</NAME><GUID>co-2</GUID>' +
            '<BASICCOMPANYFORMALNAME>Centuary Processiing Mill (India) Pvt. Ltd.</BASICCOMPANYFORMALNAME>' +
            '<CZADDRESS>19 Thirunagar Colony, Erode - 638003</CZADDRESS><STATENAME>Tamil Nadu</STATENAME></COMPANY></ENVELOPE>',
        );
      }
      if (body.includes('CzTaxUnits')) {
        return new Response(
          '<ENVELOPE><TAXUNIT NAME="Default Tax Unit"><GSTIN>33AACCC6966G1ZM</GSTIN></TAXUNIT></ENVELOPE>',
        );
      }
      return new Response('<ENVELOPE></ENVELOPE>');
    }) as typeof fetch;
    try {
      const [co] = await new TallyClient('http://127.0.0.1:9000', '').companiesDetailed();
      assert.equal(co?.gstin, '33AACCC6966G1ZM');
      assert.deepEqual(co?.address, ['19 Thirunagar Colony', 'Erode - 638003']);
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe('Receipt read back from Tally', () => {
  it('extracts method from Narration when TRANSACTIONTYPE is Others, keeps Narration, UTR ref, and UPDATEDDATETIME', () => {
    const v = voucher(
      '<GUID>rcpt-917</GUID><VOUCHERNUMBER>917</VOUCHERNUMBER><DATE>20261203</DATE>' +
        '<UPDATEDDATETIME>20261204173532000</UPDATEDDATETIME>' +
        '<PARTYLEDGERNAME>Hemantkumar &amp; Co - Pune</PARTYLEDGERNAME>' +
        '<NARRATION>NEFT CR-UTIB0000305-HEMANT KUMAR CO-AXODH33720337793</NARRATION>' +
        '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Hemantkumar &amp; Co - Pune</LEDGERNAME><AMOUNT>24255.00</AMOUNT>' +
        '<BILLALLOCATIONS.LIST><NAME>604/26-27</NAME><BILLTYPE>Agst Ref</BILLTYPE><AMOUNT>24255.00</AMOUNT></BILLALLOCATIONS.LIST></ALLLEDGERENTRIES.LIST>' +
        '<ALLLEDGERENTRIES.LIST><LEDGERNAME>HDFC Bank</LEDGERNAME><AMOUNT>-24255.00</AMOUNT>' +
        '<BANKALLOCATIONS.LIST><TRANSACTIONTYPE>Others</TRANSACTIONTYPE><INSTRUMENTNUMBER>AXODH33720337793</INSTRUMENTNUMBER></BANKALLOCATIONS.LIST></ALLLEDGERENTRIES.LIST>',
    );
    const receipt = toReceipt(v);
    assert.equal(receipt.method, 'NEFT');
    assert.equal(receipt.ref, 'AXODH33720337793');
    assert.equal(receipt.narration, 'NEFT CR-UTIB0000305-HEMANT KUMAR CO-AXODH33720337793');
    assert.equal(receipt.updatedAt, '20261204173532000');
    assert.deepEqual(receipt.bills, [{ number: '604/26-27', amount: 24255 }]);
    assert.equal(receipt.amount, 24255);
  });

  it('extracts total amount and party from ledger entries on On Account receipts without bill allocations', () => {
    const v = voucher(
      '<GUID>g-onacc-1</GUID><VOUCHERNUMBER>RCPT-901</VOUCHERNUMBER><DATE>20261206</DATE>' +
        '<PARTYLEDGERNAME>Sri Lakshmi Textiles</PARTYLEDGERNAME><NARRATION>On Account NEFT</NARRATION>' +
        '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Sri Lakshmi Textiles</LEDGERNAME><AMOUNT>18500.00</AMOUNT></ALLLEDGERENTRIES.LIST>' +
        '<ALLLEDGERENTRIES.LIST><LEDGERNAME>HDFC Bank</LEDGERNAME><AMOUNT>-18500.00</AMOUNT></ALLLEDGERENTRIES.LIST>',
    );
    const receipt = toReceipt(v);
    assert.equal(receipt.party, 'Sri Lakshmi Textiles');
    assert.equal(receipt.amount, 18500);
    assert.deepEqual(receipt.bills, []);
  });
});


describe('Pre-closed Sales Orders and Performa/Proforma Discount rows', () => {
  it('marks Sales Order as preClosed when all batch allocations carry ORDERPRECLOSEDATE', () => {
    const so = toSalesOrder(
      voucher(
        '<GUID>so-pc-1</GUID><VOUCHERNUMBER>ORD-201</VOUCHERNUMBER><DATE>20261205</DATE><PARTYLEDGERNAME>KVR Garments</PARTYLEDGERNAME>' +
          '<ALLINVENTORYENTRIES.LIST><STOCKITEMNAME>Poplin</STOCKITEMNAME><ACTUALQTY>100 Mtr</ACTUALQTY><RATE>100/Mtr</RATE><AMOUNT>10000</AMOUNT>' +
          '<BATCHALLOCATIONS.LIST><ORDERPRECLOSEDATE>20261205</ORDERPRECLOSEDATE><ORDERPRECLOSEREASON>Short closed by mill</ORDERPRECLOSEREASON></BATCHALLOCATIONS.LIST>' +
          '</ALLINVENTORYENTRIES.LIST>',
      ),
      { orderRef: 'ORD-[0-9]+', ledgers },
    );
    assert.equal(so.preClosed, true);
    assert.equal(so.preCloseReason, 'Short closed by mill');
  });

  it('recognises Performa Invoice and captures positive-signed discount ledger rows', () => {
    const inv = toInvoice(
      voucher(
        '<GUID>pf-1</GUID><VOUCHERTYPENAME>Performa Invoice</VOUCHERTYPENAME><VOUCHERNUMBER>PF-12</VOUCHERNUMBER><DATE>20261205</DATE><PARTYLEDGERNAME>KVR Garments</PARTYLEDGERNAME>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>KVR Garments</LEDGERNAME><ISPARTYLEDGER>Yes</ISPARTYLEDGER><AMOUNT>-9800.00</AMOUNT></ALLLEDGERENTRIES.LIST>' +
          '<ALLLEDGERENTRIES.LIST><LEDGERNAME>Trade Discount</LEDGERNAME><RATEOFINVOICETAX>2</RATEOFINVOICETAX><AMOUNT>200.00</AMOUNT></ALLLEDGERENTRIES.LIST>' +
          '<ALLINVENTORYENTRIES.LIST><STOCKITEMNAME>Poplin</STOCKITEMNAME><ACTUALQTY>100 Mtr</ACTUALQTY><RATE>100.00/Mtr</RATE><AMOUNT>10000.00</AMOUNT></ALLINVENTORYENTRIES.LIST>',
      ),
      { apiUrl: '', key: '', tallyUrl: '', ...financial },
    );
    assert.equal(inv.isProforma, true);
    assert.equal(inv.discount, 200);
    assert.equal(inv.ledgerRows?.find((r) => r.kind === 'discount')?.amount, -200);
  });
});

describe('TallyClient.unitNames', () => {
  it('collects unit primary names and aliases lowercased for case-insensitive matching', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(
        '<ENVELOPE><UNIT NAME="KGS"><NAME>KGS</NAME><LANGUAGENAME.LIST><NAME.LIST><NAME>KGS</NAME><NAME>Kgs</NAME></NAME.LIST></LANGUAGENAME.LIST></UNIT>' +
          '<UNIT NAME="NOS"><NAME>NOS</NAME><LANGUAGENAME.LIST><NAME.LIST><NAME>NOS</NAME><NAME>Pcs</NAME></NAME.LIST></LANGUAGENAME.LIST></UNIT></ENVELOPE>',
      )) as typeof fetch;
    try {
      const units = await new TallyClient('http://127.0.0.1:9000', '').unitNames();
      assert.equal(units.has('kgs'), true);
      assert.equal(units.has('pcs'), true);
      assert.equal(units.has('mtr'), false);
    } finally {
      globalThis.fetch = original;
    }
  });
});
