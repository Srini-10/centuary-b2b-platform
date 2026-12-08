import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import type { PushStockItem } from '@cz/contracts';
import { DEFAULT_ITEM_LABELS, readLabelled, ShapeStore, shapedXml, stockMastersEnvelope } from './item-labels.ts';
import { stockItemXml } from './tally-xml.ts';
import { find, parseXml } from './xml.ts';

// Tally's masters export of two items: one customised with user-defined fields, one holding them under native names.
const EXPORT = `<ENVELOPE><BODY><IMPORTDATA><REQUESTDATA>
<TALLYMESSAGE xmlns:UDF="TallyUDF"><STOCKITEM NAME="Test 5 Sort &amp; Width" RESERVEDNAME="">
  <GUID>g-5</GUID><PARENT>Cotton</PARENT>
  <UDF:SORTNUM.LIST DESC="\`Sort No.\`" ISLIST="YES" TYPE="String" INDEX="1003"><UDF:SORTNUM DESC="\`Sort No.\`">00001</UDF:SORTNUM></UDF:SORTNUM.LIST>
  <UDF:ITEMDIM.LIST DESC="\`Dimension\`" ISLIST="YES" TYPE="String" INDEX="1004"><UDF:ITEMDIM DESC="\`Dimension\`">145</UDF:ITEMDIM></UDF:ITEMDIM.LIST>
</STOCKITEM></TALLYMESSAGE>
<TALLYMESSAGE><STOCKITEM NAME="Prince-91" RESERVEDNAME=""><GUID>g-91</GUID><SORTNO>S-17</SORTNO><DIMENSION>91</DIMENSION>
  <STANDARDPRICELIST.LIST><DATE>20260401</DATE><RATE>118.00/Mtr</RATE></STANDARDPRICELIST.LIST>
  <FULLPRICELIST.LIST><DATE>20260401</DATE><PRICELEVEL>Dealer</PRICELEVEL><PRICELEVELLIST.LIST><STARTINGFROM>1000</STARTINGFROM><ENDINGAT>0</ENDINGAT><RATE>108.00/Mtr</RATE><DISCOUNT>0</DISCOUNT></PRICELEVELLIST.LIST></FULLPRICELIST.LIST>
  <STANDARDCOSTLIST.LIST><DATE>20260401</DATE><RATE>90.00/Mtr</RATE></STANDARDCOSTLIST.LIST>
</STOCKITEM></TALLYMESSAGE>
</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>`;

// An item the platform writes with nothing to send for its Sort No., Dimension or benchmark.
const itemPush: PushStockItem = {
  name: 'A',
  alias: '',
  partNo: '',
  sortNo: '',
  width: '',
  reorder: '',
  group: 'Cotton',
  category: '',
  unit: 'Mtr',
  gstRate: 5,
  hsn: '',
  rate: 0,
  priceLevel: '',
  batchEnabled: false,
  description: '',
};

describe('Sort No. and Dimension by their label', () => {  it("reads a customised Tally's own fields by the label its screen shows", () => {
    const { byKey } = readLabelled(EXPORT, DEFAULT_ITEM_LABELS);
    assert.deepEqual(byKey.get('guid:g-5'), { sortNo: '00001', width: '145' });
    assert.deepEqual(byKey.get('name:test 5 sort & width'), { sortNo: '00001', width: '145' });
  });

  it('reads native fields too', () => {
    assert.deepEqual(readLabelled(EXPORT, DEFAULT_ITEM_LABELS).byKey.get('guid:g-91'), { sortNo: 'S-17', width: '91' });
  });

  it('takes the labels the platform sends', () => {
    assert.deepEqual(readLabelled(EXPORT, { sortNo: ['Sort No'], width: ['Item Width'], reorder: [] }).byKey.get('guid:g-5'), { sortNo: '00001' });
  });

  it('writes a value back in exactly the shape Tally exported it', () => {
    const { shapes } = readLabelled(EXPORT, DEFAULT_ITEM_LABELS);
    const xml = stockItemXml('Alter', 'Test 5 Sort & Width', { name: 'Test 5 Sort & Width', alias: '', partNo: '', sortNo: '00002', width: '150', reorder: '', group: 'Cotton', category: '', unit: 'Mtr', gstRate: 5, hsn: '', rate: 0, priceLevel: '', batchEnabled: false, description: '' }, shapes);
    const list = find(parseXml(xml), 'UDF:SORTNUM.LIST')[0]!;
    assert.equal(list.attrs.INDEX, '1003');
    assert.equal(list.attrs.DESC, '`Sort No.`');
    assert.equal(list.children[0]!.name, 'UDF:SORTNUM');
    assert.equal(list.children[0]!.text, '00002');
    assert.equal(find(parseXml(xml), 'UDF:ITEMDIM')[0]!.text, '150');
    // The guessed native names are not sent alongside, so Tally never sees two answers for one field.
    assert.equal(find(parseXml(xml), 'SORTNO').length, 0);
  });

  it('writes nothing for a blank value, so Tally keeps its own', () => {
    const { shapes } = readLabelled(EXPORT, DEFAULT_ITEM_LABELS);
    assert.equal(shapedXml(shapes.sortNo, '  '), '');
  });

  it('remembers each company’s shapes between runs', () => {
    const store = ShapeStore.in(mkdtempSync(join(tmpdir(), 'cz-shapes-')));
    store.set('Demo', readLabelled(EXPORT, DEFAULT_ITEM_LABELS).shapes);
    assert.equal(store.get('Demo').width?.list, 'UDF:ITEMDIM.LIST');
    assert.deepEqual(store.get('Other'), {});
  });

  it('takes a label that holds the wanted words, but never a field name that merely contains them', () => {
    const xml = `<STOCKITEM NAME="A"><GUID>a</GUID><UDF:X.LIST DESC="\`Sort No. (Item)\`"><UDF:X>7</UDF:X></UDF:X.LIST><ISDIMENSIONAPPLICABLE>Yes</ISDIMENSIONAPPLICABLE></STOCKITEM>`;
    assert.deepEqual(readLabelled(xml, DEFAULT_ITEM_LABELS).byKey.get('guid:a'), { sortNo: '7' });
  });

  it('reads an unlabelled user-defined field once the platform names its element', () => {
    const xml = `<STOCKITEM NAME="A"><GUID>a</GUID><UDF:_UDF_1003.LIST DESC="" ISLIST="YES" INDEX="1003"><UDF:_UDF_1003>00001</UDF:_UDF_1003></UDF:_UDF_1003.LIST></STOCKITEM>`;
    assert.deepEqual(readLabelled(xml, DEFAULT_ITEM_LABELS).byKey.get('guid:a'), {});
    assert.deepEqual(readLabelled(xml, { sortNo: ['UDF:_UDF_1003'], width: [], reorder: [] }).byKey.get('guid:a'), { sortNo: '00001' });
  });

  it('lists every field the export carries, for the platform to see where a Tally keeps what', () => {
    const { seen } = readLabelled(EXPORT, DEFAULT_ITEM_LABELS);
    assert.equal(seen.items, 2);
    assert.ok(seen.entries.includes('UDF:SORTNUM.LIST [Sort No.]/UDF:SORTNUM [Sort No.] = 00001'));
    assert.ok(seen.entries.includes('DIMENSION = 91'));
  });

  it("reads the client's CenturySortNo and CenturyDim once the platform names them", () => {
    const xml = `<STOCKITEM NAME="A"><GUID>a</GUID><UDF:CENTURYSORTNO.LIST DESC="\`CenturySortNo\`" ISLIST="YES" TYPE="String" INDEX="1"><UDF:CENTURYSORTNO DESC="\`CenturySortNo\`">1010</UDF:CENTURYSORTNO></UDF:CENTURYSORTNO.LIST><UDF:CENTURYDIM.LIST DESC="\`CenturyDim\`" ISLIST="YES" TYPE="String" INDEX="2"><UDF:CENTURYDIM DESC="\`CenturyDim\`">112</UDF:CENTURYDIM></UDF:CENTURYDIM.LIST></STOCKITEM>`;
    const labels = { sortNo: ['CenturySortNo', 'Sort No'], width: ['CenturyDim', 'Dimension'], reorder: [] };
    const found = readLabelled(xml, labels);
    assert.deepEqual(found.byKey.get('guid:a'), { sortNo: '1010', width: '112' });
    assert.equal(found.shapes.width?.value, 'UDF:CENTURYDIM');
    // Without the platform's names, only the Sort No. is recognised, by the words its label holds.
    assert.deepEqual(readLabelled(xml, DEFAULT_ITEM_LABELS).byKey.get('guid:a'), { sortNo: '1010' });
  });

  it('reads the Re-order Level Tally holds natively, and writes the benchmark back to that same element', () => {
    const found = readLabelled(`<STOCKITEM NAME="A"><GUID>a</GUID><REORDERLEVEL>1200.00 Mtr</REORDERLEVEL></STOCKITEM>`, DEFAULT_ITEM_LABELS);
    assert.deepEqual(found.byKey.get('guid:a'), { reorder: '1200.00 Mtr' });
    // A field Tally knows has no list shape, so the write names the element it was read from.
    const xml = stockItemXml('Alter', 'A', { ...itemPush, reorder: '1500' }, found.shapes);
    assert.equal(find(parseXml(xml), 'REORDERLEVEL')[0]!.text, '1500');
  });

  it("reads a Re-order Level a Tally keeps as a field of its own by its label, and hands it back in that shape", () => {
    const xml = `<STOCKITEM NAME="A"><GUID>a</GUID><UDF:CENTURYREORDER.LIST DESC="\`Re-order Level\`" ISLIST="YES" TYPE="Number" INDEX="7"><UDF:CENTURYREORDER DESC="\`Re-order Level\`">1200</UDF:CENTURYREORDER></UDF:CENTURYREORDER.LIST></STOCKITEM>`;
    const found = readLabelled(xml, DEFAULT_ITEM_LABELS);
    assert.deepEqual(found.byKey.get('guid:a'), { reorder: '1200' });
    const written = stockItemXml('Alter', 'A', { ...itemPush, reorder: '1500' }, found.shapes);
    assert.equal(find(parseXml(written), 'UDF:CENTURYREORDER')[0]!.text, '1500');
    // The guessed native name is not sent alongside, so Tally never sees two answers for one field.
    assert.equal(find(parseXml(written), 'REORDERLEVEL').length, 0);
  });

  it('writes no benchmark at all when the platform has none, so Tally keeps its own', () => {
    assert.doesNotMatch(stockItemXml('Alter', 'A', itemPush, {}), /REORDERLEVEL/);
  });

  it("asks for Tally's own stock item masters export for the company", () => {
    const xml = stockMastersEnvelope('A & B');
    assert.match(xml, /<REPORTNAME>List of Accounts<\/REPORTNAME>/);
    assert.match(xml, /<ACCOUNTTYPE>Stock Items<\/ACCOUNTTYPE>/);
    assert.match(xml, /<SVCURRENTCOMPANY>A &amp; B<\/SVCURRENTCOMPANY>/);
  });
});

describe('The rates an item holds in Tally, read and written back the same way', () => {
  const push = { name: 'Prince-91', alias: '', partNo: '', sortNo: '', width: '', reorder: '', group: 'Cotton', category: '', unit: 'Mtr', gstRate: 5, hsn: '', rate: 125, priceLevel: '', batchEnabled: false, description: '' };
  const found = readLabelled(EXPORT, DEFAULT_ITEM_LABELS);

  it("reads the item's own selling price and each price level with its slab, and leaves the purchase rate alone", () => {
    assert.deepEqual(found.prices.get('guid:g-91'), [
      { level: '', rate: 118, unit: 'Mtr', from: 0, to: 0, date: '2026-04-01' },
      { level: 'Dealer', rate: 108, unit: 'Mtr', from: 1000, to: 0, date: '2026-04-01' },
    ]);
    assert.equal(found.prices.get('name:prince-91')?.length, 2);
    // An item the books hold no rates for says nothing about rates.
    assert.equal(found.prices.get('guid:g-5'), undefined);
  });

  it("keeps the shape each rate sits in, so a write hands Tally back what it exported", () => {
    assert.deepEqual(found.price, {
      standard: { list: 'STANDARDPRICELIST.LIST', date: 'DATE', rate: 'RATE' },
      level: { list: 'FULLPRICELIST.LIST', date: 'DATE', name: 'PRICELEVEL', slab: 'PRICELEVELLIST.LIST', rate: 'RATE' },
    });
  });

  it('writes the platform’s rate into the level these books were read holding', () => {
    const standard = stockItemXml('Alter', 'Prince-91', push, { price: found.price });
    assert.match(standard, /<STANDARDPRICELIST.LIST><DATE>\d{8}<\/DATE><RATE>125.00\/Mtr<\/RATE><\/STANDARDPRICELIST.LIST>/);
    const level = stockItemXml('Alter', 'Prince-91', { ...push, priceLevel: 'Dealer' }, { price: found.price });
    assert.match(level, /<FULLPRICELIST.LIST><DATE>\d{8}<\/DATE><PRICELEVEL>Dealer<\/PRICELEVEL><PRICELEVELLIST.LIST><RATE>125.00\/Mtr<\/RATE><\/PRICELEVELLIST.LIST><\/FULLPRICELIST.LIST>/);
    // The purchase rate is the accountant's, so no write touches it.
    assert.doesNotMatch(level, /STANDARDCOSTLIST/);
  });

  it('writes no rate when rate is 0, and falls back to standard PRICELIST shape when uncached', () => {
    assert.doesNotMatch(stockItemXml('Alter', 'Prince-91', { ...push, rate: 0 }, { price: found.price }), /PRICELIST/);
    assert.match(stockItemXml('Alter', 'Prince-91', push, {}), /<STANDARDPRICELIST\.LIST>/);
    assert.match(stockItemXml('Alter', 'Prince-91', push, { price: { level: found.price!.level } }), /<STANDARDPRICELIST\.LIST>/);
    assert.match(stockItemXml('Alter', 'Prince-91', { ...push, priceLevel: 'Dealer' }, { price: { standard: found.price!.standard } }), /<FULLPRICELIST\.LIST>/);
  });
});
