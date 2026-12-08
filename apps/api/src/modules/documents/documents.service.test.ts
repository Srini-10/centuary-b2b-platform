import { invoiceDoc, orderForm, proformaDoc } from '@cz/documents';
import { describe, expect, it, vi } from 'vitest';
import { DocumentsService } from './documents.service.js';

const viewer = {
  id: 'u-1',
  role: 'Owner' as const,
  name: 'Suresh',
  companyId: 'comp-1',
  customerId: null,
};

const sampleSlip = {
  id: 'slip-1',
  ref: 'PS-206',
  serialNo: '206/26-27',
  date: '2026-11-28',
  shift: 'Shift A' as const,
  category: 'Cotton',
  baleType: 'Full Bale' as const,
  packingType: 'Carton' as const,
  frGroup: '',
  collectorNo: '',
  exciseNo: '',
  contractNo: '609/26-27',
  sampleLength: '',
  flags: '',
  fentsRags: '',
  description: 'Bale 1029 · PERFORMA',
  nettWt: 42.5,
  grossWt: 44,
  status: 'Completed' as const,
  source: 'tally' as const,
  tallyDnNumber: '206/26-27',
  version: 1,
  completedAt: '2026-11-28T09:00:00Z',
  qualities: [
    {
      sortNos: ['119'],
      quality: 'Lakes Beauty (119)',
      rate: 120,
      pieces: Array.from({ length: 5 }, () => ({ sortNo: '119', metres: 30 })),
    },
    {
      sortNos: ['119'],
      quality: 'Royal Beauty / Lux Beauty - 119',
      rate: 117,
      pieces: Array.from({ length: 5 }, () => ({ sortNo: '119', metres: 30 })),
    },
  ],
  seller: {
    name: 'Centuary Processiing Mill (India) Pvt. Ltd.',
    office: 'Centuary Bhavan, 19, Thirunagar Colony, 4th Street',
    addr: 'Erode - 638003',
    gstin: '33AACCC6966G1ZM',
    cin: 'U17121TZ2004PTC011397',
    email: 'centuaryprocessingmills@gmail.com',
    bank: { name: 'HDFC Bank', account: '502000123456', branchIfsc: 'Erode · HDFC0000123' },
  },
  totals: { pieces: 10, metres: 300, sqMtr: 360 },
  order: {
    id: 'ord-609',
    ref: '609/26-27',
    business: 'Holy Traders',
    status: 'Packed' as const,
    payMode: '30 Days' as never,
    orderedMetres: 300,
    cutLength: null,
    lineCuts: false,
    qualities: [
      { quality: 'Lakes Beauty (119)', rate: 120 },
      { quality: 'Royal Beauty / Lux Beauty - 119', rate: 117 },
    ],
    orderedAt: '2026-11-28T00:00:00Z',
    placedAt: '2026-11-28T00:00:00Z',
    address: '11-142, 1st Line Main Road, Guntur - 522034',
    gstNo: '37CSWPP5767M1ZD',
    transport: 'Sri Kannayi Amman Transport',
    deliveryPlace: 'Guntur',
    deliveryMode: 'Transport' as never,
    deliveryDate: '2026-11-28',
    lr: 'LR-99',
    narration: 'Delivery: Ready Delivery | Transport: Sri Kannayi Amman Transport | Volume discount (2%)',
  },
};

function makeDocumentsService() {
  const packing = { get: vi.fn().mockResolvedValue(sampleSlip) };
  return new DocumentsService({} as never, {} as never, {} as never, packing as never, {} as never);
}

describe('DocumentsService packingSlip & deliveryNote', () => {
  it('renders Packing Slip with Tally header, 20-piece strip, existing controls and Party Name', async () => {
    const service = makeDocumentsService();
    const html = await service.packingSlip('slip-1', viewer);

    expect(html).toContain('PACKING SLIP');
    expect(html).toContain('28/11/2026');
    expect(html).toContain('Party Name : Holy Traders');
    expect(html).toContain('Page No : 1');
    expect(html).toContain('Bale No.');
    expect(html).toContain('1029');
    expect(html).toContain('Type Of Packing');
    expect(html).toContain('Order No.');
    expect(html).toContain('609/26-27');
    expect(html).toContain('Remarks');
    expect(html).toContain('PERFORMA');
    expect(html).not.toContain('Volume discount (2%)');
    expect(html).toContain('Quality : Lakes Beauty (119)');
    expect(html).toContain('Tot. Pcs : 5');
    expect(html).toContain('Tot. Mtrs : 150.00');
    expect(html).toContain('repeat(20,minmax(0,1fr))');
    expect(html).not.toContain('Shift');
    expect(html).not.toContain('Excise No.');
    expect(html).not.toContain('Type of Bale');
    expect(html).not.toContain('Rate:');
    expect(html).not.toContain('Sq. Mtr');
    expect(html).toContain('Prepared by');
    expect(html).toContain('Authorised Signature');
    expect(html).toContain('This is a Computer Generated Document');
  });

  it('renders yellow Delivery Note pad with Tally voucher layout, amount in words, PAN and Bale/Pcs', async () => {
    const service = makeDocumentsService();
    const html = await service.deliveryNote('slip-1', viewer);

    expect(html).toContain('DELIVERY NOTE');
    expect(html).toContain('#FBF3C4');
    expect(html).toContain('Buyer (Bill to)');
    expect(html).toContain('Holy Traders');
    expect(html).toContain('Delivery Note No.');
    expect(html).toContain('206/26-27');
    expect(html).toContain('Packing Slip Ref.');
    expect(html).toContain('PS-206');
    expect(html).toContain('Bale No. : 1029');
    expect(html).toContain('Pcs : 10');
    expect(html).toContain('Description of Goods');
    expect(html).toContain('300.00 Mtrs');
    expect(html).toContain('35,550.00');
    expect(html).toContain('Amount Chargeable (in words)');
    expect(html).toContain('Indian Rupees Thirty Five Thousand Five Hundred Fifty Only');
    expect(html).toContain('Volume discount (2%)');
    expect(html).not.toContain('PERFORMA');
    expect(html).toContain("Company's PAN");
    expect(html).toContain('AACCC6966G');
    expect(html).toContain('Recd. in Good Condition');
    expect(html).toContain('Authorised Signatory');
    expect(html).toContain('This is a Computer Generated Document');
  });

  it('omits TOTAL summary rows from printed Order Form while keeping rates and narration', () => {
    const html = orderForm({
      ref: '60/26-27',
      placedAt: '2026-12-01T00:00:00Z',
      orderedAt: '2026-12-01T00:00:00Z',
      transport: 'Kataria Transport Company',
      deliveryPlace: 'Erode',
      deliveryMode: 'Ready Delivery',
      remarks: '',
      narration: 'Delivery: Ready Delivery | Transport: Kataria Transport Company | Volume discount (2%)',
      customer: { contact: 'K V Rajan', mobile: '+91 96297 73348', business: 'KVR Garments', address: '5A Mill Lane', city: 'Gobi', gstNo: '33AAGFK5521D1Z2' },
      agent: null,
      lines: [{ desc: 'Test 11 in Tally Qr (30 cut × 30 m)', qty: 900, tan: 30, price: 111 }],
      subtotal: 99900,
      discountPct: 2,
      discount: 1998,
      total: 97902,
    });

    expect(html).toContain('ORDER FORM');
    expect(html).toContain('Test 11 in Tally Qr');
    expect(html).toContain('Volume discount (2%)');
    expect(html).not.toContain('>TOTAL<');
    expect(html).not.toContain('99,900');
    expect(html).not.toContain('97,902');
  });

  it('renders Tax Invoice in client Tally format with HSN tax summary, words, narration and bank details', () => {
    const html = invoiceDoc({
      number: '31/26-27',
      orderRef: '59/26-27',
      orderDate: '2026-12-01T00:00:00Z',
      deliveryNote: '18/26-27',
      deliveryNoteDate: '2026-12-02',
      baleNo: '1010',
      date: '2026-12-02T00:00:00Z',
      customer: {
        business: 'Jain Textiles',
        address: '75/A, 5th Cross Rd R.K Colony, J. P. Nagar',
        gstNo: '33AACCC6966G1ZM',
        agentName: 'Jinesh Jain',
      },
      transport: 'Kataria Transport Company',
      bookedTo: 'J. P. Nagar',
      lr: 'LR-10',
      lines: [
        {
          lNo: '1',
          orderNo: '59/26-27',
          desc: 'Test 10 in Tally QR',
          bale: '1010',
          pieces: '3',
          metres: 300,
          rate: 110,
          amount: 33000,
          gstRate: 5,
          hsn: '520812',
          parts: [],
        },
      ],
      figures: {
        goods: 33000,
        discountPct: 0,
        discount: 0,
        proformaPct: 0,
        proformaDiscount: 0,
        taxable: 33000,
        cgst: 825,
        sgst: 825,
        igst: 0,
        total: 34650,
      },
      total: 34650,
      narration: 'Delivery: Ready Delivery | Transport: Kataria Transport Company',
      seller: {
        ...sampleSlip.seller,
        phone: '',
        mobile: '',
        offMobile: '',
        jurisdiction: 'Subject to Erode Jurisdiction',
      },
    });

    expect(html).toContain('Tax Invoice');
    expect(html).toContain('31/26-27');
    expect(html).toContain('2-Dec-26');
    expect(html).toContain("Bale<br>No's");
    expect(html).toContain('Test 10 in Tally QR');
    expect(html).toContain('CGST Output');
    expect(html).toContain('SGST Output');
    expect(html).toContain('300.00 Mtr');
    expect(html).toContain('34,650.00');
    expect(html).toContain('Indian Rupees Thirty Four Thousand Six Hundred Fifty Only');
    expect(html).toContain('Taxable<br>Value');
    expect(html).toContain('Tax Amount (in words)');
    expect(html).toContain('Indian Rupees One Thousand Six Hundred Fifty Only');
    expect(html).toContain('Narration :');
    expect(html).toContain("Company's Bank Details");
    expect(html).toContain('This is a Computer Generated Invoice');
  });

  it('renders PROFORMA INVOICE in client Tally format with logo, packed qty note, jurisdiction and IGST', () => {
    const html = proformaDoc({
      orderRef: '430/26-27',
      placedAt: '2026-09-26T00:00:00Z',
      orderedAt: '2026-09-26T00:00:00Z',
      slipRef: 'PS-761',
      deliveryNote: '761',
      deliveryNoteDate: '2026-10-10',
      bales: '761,762',
      customer: {
        business: 'Bahar-E-Alam Cloth House',
        address: 'Kathghar, Post : Moradabad-244001',
        gstNo: '09AABCB1234D1Z5',
      },
      agentName: 'D.D',
      transport: 'Jaipur Golden Transport Co. Pvt. Ltd.',
      destination: 'Moradabad',
      cutLength: null,
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      lines: [
        { lNo: '89', desc: '1st Fleet - 89', pieces: '2', metres: 51, rate: 70, amount: 3570, hsn: '520812' },
        { lNo: '150', desc: 'Rahi (150)', pieces: '15', metres: 241.25, rate: 75, amount: 18093.75, hsn: '520811' },
      ],
      orderedMetres: 350,
      packedMetres: 292.25,
      subtotal: 21663.75,
      igst: 1083.19,
      gst: 1083.19,
      total: 22747,
      seller: {
        ...sampleSlip.seller,
        phone: '',
        mobile: '',
        offMobile: '',
        jurisdiction: 'Subject to Erode Jurisdiction',
      },
    });

    expect(html).toContain('PROFORMA INVOICE');
    expect(html).toContain('data:image/jpeg;base64,');
    expect(html).toContain('e-Way Bill No.');
    expect(html).toContain('IGST Output');
    expect(html).toContain('Packed Qty: 292.25 m (of 350 m ordered)');
    expect(html).toContain('Indian Rupees Twenty Two Thousand Seven Hundred Forty Seven Only');
    expect(html).toContain('SUBJECT TO ERODE JURISDICTION');
    expect(html).toContain('This is a Computer Generated Invoice');
  });
});
