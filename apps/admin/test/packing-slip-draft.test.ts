import type { Slip } from '@cz/contracts';
import { describe, expect, it } from 'vitest';
import { toPaper } from '../src/features/packing/PackingSlipEditor';

describe('Scenario: Create a packing slip draft', () => {
  it('correctly maps and retains all free-text fields in saved draft rehydration', () => {
    const mockSavedSlip: Slip = {
      id: 'slip-12345',
      ref: 'PS-610',
      number: 610,
      serialNo: '610',
      date: '2026-10-23',
      shift: 'Shift B',
      category: 'Export Cotton',
      baleType: 'Full Bale',
      packingType: 'Box',
      frGroup: 'FR-01',
      collectorNo: 'COLL-8899',
      exciseNo: 'EXC-1002',
      contractNo: 'ORD-501',
      sampleLength: '2.5m cutting',
      flags: 'Green Priority Flag',
      fentsRags: 'None / Clean Cut',
      description: 'Special shipment for festive showroom display',
      nettWt: 450.5,
      grossWt: 475.0,
      status: 'Draft',
      completedAt: null,
      version: 1,
      totals: {
        pieces: 10,
        metres: 500,
        sqMtr: 575,
      },
      qualities: [
        {
          quality: 'Premium Cotton Poplin 40s · White',
          rate: 118,
          sortNos: ['101', '102'],
          pieces: [
            { sortNo: '101', metres: 50 },
            { sortNo: '102', metres: 50 },
          ],
        },
      ],
      order: {
        id: 'order-101',
        ref: 'ORD-501',
        business: 'Centuary Textile Distributors',
        status: 'Approved',
        payMode: 'Normal',
        orderedMetres: 500,
        cutLength: null,
        lineCuts: false,
        qualities: [{ quality: 'Premium Cotton Poplin 40s · White', rate: 118 }],
      },
      seller: {
        name: 'Centuary Processing Mills',
        gstin: '33AABCC1234D1Z5',
        addr: 'Industrial Area',
        office: 'Mill Head Office',
        phone: '0421-223344',
        offMobile: '9876543210',
      },
    };

    const paper = toPaper(mockSavedSlip);

    // Verify all header fields are retained
    expect(paper.date).toBe('2026-10-23');
    expect(paper.serialNo).toBe('610');
    expect(paper.shift).toBe('Shift B');
    expect(paper.category).toBe('Export Cotton');
    expect(paper.baleType).toBe('Full Bale');
    expect(paper.packingType).toBe('Box');
    expect(paper.frGroup).toBe('FR-01');

    // Verify free-text inputs that were previously observed empty
    expect(paper.collectorNo).toBe('COLL-8899');
    expect(paper.sampleLength).toBe('2.5m cutting');
    expect(paper.flags).toBe('Green Priority Flag');
    expect(paper.fentsRags).toBe('None / Clean Cut');
    expect(paper.description).toBe('Special shipment for festive showroom display');

    // Verify weight & qualities
    expect(paper.nettWt).toBe(450.5);
    expect(paper.grossWt).toBe(475.0);
    expect(paper.qualities).toHaveLength(1);
    expect(paper.qualities[0]!.quality).toBe('Premium Cotton Poplin 40s · White');
    expect(paper.qualities[0]!.pieces).toHaveLength(2);
  });

  it('provides safe fallbacks for blank draft creation', () => {
    const mockDraft = {
      ref: 'PS-611',
      serialNo: '611',
      date: '2026-10-23',
      shift: 'Shift A' as const,
      category: '',
      baleType: 'Full Bale' as const,
      packingType: 'Bale' as const,
      frGroup: '',
      collectorNo: '',
      exciseNo: '',
      contractNo: 'ORD-502',
      sampleLength: '',
      flags: '',
      fentsRags: '',
      description: '',
      nettWt: null,
      grossWt: null,
      qualities: [],
      order: {
        id: 'order-102',
        ref: 'ORD-502',
        business: 'Apex Mills',
        status: 'Approved' as const,
        payMode: 'Normal' as const,
        orderedMetres: 200,
        cutLength: null,
        lineCuts: false,
        qualities: [],
      },
      seller: {
        name: 'Centuary Processing Mills',
        gstin: '33AABCC1234D1Z5',
        addr: 'Industrial Area',
        office: 'Mill Head Office',
        phone: '0421-223344',
        offMobile: '9876543210',
      },
    };

    const paper = toPaper(mockDraft);
    expect(paper.collectorNo).toBe('');
    expect(paper.sampleLength).toBe('');
    expect(paper.flags).toBe('');
    expect(paper.fentsRags).toBe('');
    expect(paper.description).toBe('');
    expect(paper.serialNo).toBe('611');
  });
});

