import { pricelistDoc } from '@cz/documents';
import { narrate, salesOrderFields } from '../tally/sales-order-fields.js';
import { OrdersRepository } from '../orders/orders.repository.js';
import { DocumentsService } from '../documents/documents.service.js';
import { describe, expect, it, vi } from 'vitest';

const getTableName = (t: unknown) => {
  const row = t as Record<PropertyKey, unknown> | undefined;
  return (row?.[Symbol.for('drizzle:Name')] as string | undefined) ?? '';
};

describe('DB-driven offers across OrdersRepository, Tally narration, and Pricelist', () => {
  it('hides stale hardcoded discountPct=2 when discount=0 and no DB offer is attached, while keeping real DB offers & Tally discounts', async () => {
    const baseOrderRow = {
      id: 'ord-20',
      companyId: 'comp-1',
      customerId: 'cust-1',
      agentId: null,
      number: 20,
      orderNumber: 20,
      voucherNo: '20/26-27',
      placedAt: new Date('2026-11-05T10:00:00Z'),
      orderedAt: new Date('2026-11-05T10:00:00Z'),
      placedBy: 'Karthik',
      partial: false,
      payMode: 'Normal',
      proformaLabel: null,
      proformaOfferId: null,
      proformaPct: 0,
      proformaDiscount: 0,
      discountOfferId: null,
      discountLabel: null,
      discountPct: 2,
      discount: 0,
      appliedOffers: [],
      subtotal: 72000,
      taxable: 72000,
      cgst: 0,
      sgst: 0,
      igst: 0,
      total: 72000,
      rejectReason: '',
      holdReason: '',
      lr: '',
      cutLength: null,
      deliveryMode: 'Ready Delivery',
      deliveryDate: null,
      expectedDelivery: null,
      transport: 'Deepak Cargo',
      deliveryPlace: 'Bangalore',
      remarks: '',
      withdrawnAt: null,
      tallySoGuid: null,
      tallySoNumber: null,
      tallySoNarration: '',
      tallySoSyncedAt: null,
      proformaSlipId: null,
      advanceMethod: null,
      advanceRef: '',
      advanceAmount: null,
      advanceAt: null,
      advanceNotes: '',
      bookedGstNo: '',
      bookedMobile: '',
      status: 'Approved',
      version: 1,
      tags: [],
    };

    const runDetail = async (override: Partial<typeof baseOrderRow>) => {
      const makeChain = (rows: unknown[]) => {
        const p = Promise.resolve(rows) as unknown as Record<string, unknown> & Promise<unknown[]>;
        p.where = vi.fn().mockImplementation(() => p);
        p.innerJoin = vi.fn().mockImplementation(() => p);
        p.leftJoin = vi.fn().mockImplementation(() => p);
        p.orderBy = vi.fn().mockImplementation(() => p);
        p.limit = vi.fn().mockImplementation(() => p);
        return p;
      };
      const db = {
        select: vi.fn().mockImplementation(() => ({
          from: vi.fn().mockImplementation((table: unknown) => {
            const name = getTableName(table);
            if (name === 'orders') {
              return makeChain([
                {
                  order: { ...baseOrderRow, ...override },
                  business: 'Agent party',
                  contact: 'Abcd',
                  mobile: '1234567890',
                  gstNo: '33AAGCR4471F1Z5',
                  address: '4TH STREET BANGALORE',
                  agentName: null,
                  territory: null,
                },
              ]);
            }
            return makeChain([]);
          }),
        })),
      };
      const repo = new OrdersRepository(db as never);
      return repo.detail(db as never, 'ord-20', { kind: 'staff', companyId: 'comp-1', role: 'admin', id: 'u1', partyId: null } as never);
    };

    const stale = await runDetail({ discountPct: 2, discount: 0, discountOfferId: null, appliedOffers: [] });
    expect(stale.totals.discountPct).toBe(0);
    expect(stale.totals.offers).toEqual([]);

    const createdOffer = await runDetail({
      discountPct: 2,
      discountOfferId: 'offer-vol-1',
      discountLabel: 'Festival Volume 2%',
      appliedOffers: [{ id: 'offer-vol-1', label: 'Festival Volume 2%', pct: 2, type: 'volume' }],
    });
    expect(createdOffer.totals.discountPct).toBe(2);
    expect(createdOffer.totals.offers).toEqual([{ id: 'offer-vol-1', label: 'Festival Volume 2%', pct: 2, type: 'volume' }]);

    const realTallyDiscount = await runDetail({ discountPct: 2, discount: 1440, discountOfferId: null, appliedOffers: [] });
    expect(realTallyDiscount.totals.discountPct).toBe(2);
    expect(realTallyDiscount.totals.discount).toBe(1440);
  });

  it('never writes fake Volume discount (2%) to Tally narration and uses created offer names instead', () => {
    const baseFields = {
      deliveryMode: 'Ready Delivery' as const,
      deliveryDate: null,
      expectedDelivery: null,
      transport: 'Deepak Cargo',
      deliveryPlace: 'Bangalore',
      remarks: '',
      discount: 0,
      proformaDiscount: 0,
    };

    const unbacked = salesOrderFields(
      { ...baseFields, discountPct: 2, proformaPct: 0, discountOfferId: null, appliedOffers: [] },
      'Bangalore',
      null,
    );
    expect(unbacked.narration).not.toContain('Volume discount');

    const backed = narrate(baseFields, {
      ...baseFields,
      discountPct: 2,
      discountLabel: 'Festive Slab',
      discountOfferId: 'off-1',
      proformaPct: 5,
      proformaLabel: 'Advance 5%',
      proformaOfferId: 'off-2',
      appliedOffers: [
        { id: 'off-1', label: 'Festive Slab', pct: 2, type: 'volume' },
        { id: 'off-2', label: 'Advance 5%', pct: 5, type: 'proforma' },
      ],
    });
    expect(backed).toContain('Festive Slab (2%)');
    expect(backed).toContain('Advance 5% (5%)');
    expect(backed).not.toContain('Volume discount (2%)');
  });

  it('pricelistDoc omits hardcoded 2%/3%/5% slabs when empty and renders DB offers dynamically', () => {
    const noOffersHtml = pricelistDoc({
      effective: '2026-12-01',
      categories: [],
      offers: [],
    });
    expect(noOffersHtml).not.toContain('Volume slabs');
    expect(noOffersHtml).not.toContain('2% above');

    const withOffersHtml = pricelistDoc({
      effective: '2026-12-01',
      categories: [],
      offers: [{ label: 'Wholesale Bonus', minAmount: 60000, pct: 2, type: 'volume' }],
    });
    expect(withOffersHtml).toContain('Wholesale Bonus (2% above');
  });

  it('DocumentsService.pricelist queries active proforma_offers for the company', async () => {
    const db = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation((table: unknown) => {
          const name = getTableName(table);
          const rows = name === 'proforma_offers' ? [{ label: 'Q3 Volume', minAmount: 80000, pct: 3, type: 'volume' }] : [];
          const p = Promise.resolve(rows) as unknown as Record<string, unknown> & Promise<unknown[]>;
          p.where = vi.fn().mockImplementation(() => p);
          p.orderBy = vi.fn().mockImplementation(() => p);
          return p;
        }),
      })),
    };
    const svc = new DocumentsService(
      db as never,
      {} as never,
      {} as never,
      {} as never,
      { rateCard: vi.fn().mockResolvedValue({ categories: [] }) } as never,
    );
    const html = await svc.pricelist([], { kind: 'staff', companyId: 'comp-1', role: 'admin', id: 'u1', partyId: null } as never);
    expect(html).toContain('Q3 Volume (3% above');
    expect(html).not.toContain('2% above ₹60,000');
  });
});
