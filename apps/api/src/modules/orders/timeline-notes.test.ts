import { describe, expect, it } from 'vitest';
import { packingSlips } from '../../database/schema/index.js';
import { packingProgressNotes } from './orders.repository.js';

const slipBase: typeof packingSlips.$inferSelect = {
  id: 's1',
  number: 954,
  orderId: 'o1',
  serialNo: '954',
  date: '2026-12-02',
  shift: 'Day' as const,
  category: '',
  baleType: 'Carton' as const,
  packingType: 'Standard',
  frGroup: '',
  collectorNo: '',
  exciseNo: '',
  contractNo: '',
  sampleLength: '',
  flags: '',
  fentsRags: '',
  description: '',
  nettWt: null,
  grossWt: null,
  qualities: [{ name: 'Q1', pieces: [{ sortNo: 'S1', metres: 250 }] }],
  status: 'Completed' as const,
  cancelReason: '',
  completedAt: new Date('2026-12-02T13:08:00.000Z'),
  source: 'tally' as const,
  tallyDnGuid: null,
  tallyDnNumber: '22/26-27',
  tallyDnMasterId: null,
  tallyDnAlterId: null,
  tallyDnSyncedAt: new Date('2026-12-02T13:09:00.000Z'),
  version: 1,
  createdAt: new Date('2026-12-02T12:00:00.000Z'),
  updatedAt: new Date('2026-12-02T13:09:00.000Z'),
};

describe('packingProgressNotes', () => {
  it('attaches completedAt / tallyDnSyncedAt timestamp to packing summary noteEntry', () => {
    const notes = packingProgressNotes(
      [{ lineStatus: 'active', qty: 300 }],
      [
        { ...slipBase },
        {
          ...slipBase,
          id: 's2',
          number: 955,
          completedAt: null,
          tallyDnSyncedAt: new Date('2026-12-02T14:20:00.000Z'),
          qualities: [{ name: 'Q1', pieces: [{ sortNo: 'S1', metres: 50 }] }],
        },
      ],
      'Packed',
    );
    expect(notes.Packed).toEqual([
      { text: 'Fully packed (300 / 300 m) · 2 completed', at: '2026-12-02T14:20:00.000Z' },
    ]);
  });

  it('marks 100% packed as Fully packed and <100% (including 83.3%) as Partially packed in timeline notes', () => {
    const eightyThree = packingProgressNotes(
      [{ lineStatus: 'approved', qty: 300 }],
      [{ ...slipBase, qualities: [{ sortNos: ['S1'], quality: 'Q1', rate: 100, pieces: [{ sortNo: 'S1', metres: 250 }] }] }],
      'Packed',
    );
    expect(eightyThree.Packed).toEqual([
      { text: 'Fully packed (250 / 300 m) · 1 completed', at: '2026-12-02T13:08:00.000Z' },
    ]);

    const sixtySeven = packingProgressNotes(
      [{ lineStatus: 'approved', qty: 150 }],
      [{ ...slipBase, qualities: [{ sortNos: ['S1'], quality: 'Q1', rate: 100, pieces: [{ sortNo: 'S1', metres: 100 }] }] }],
      'Packed',
    );
    expect(sixtySeven.Packed).toEqual([
      { text: 'Partially packed (100 / 150 m) · 1 completed', at: '2026-12-02T13:08:00.000Z' },
    ]);
  });

  it('attaches Invoice Generated event timestamp for direct Tally invoices without slips', () => {
    const notes = packingProgressNotes(
      [{ lineStatus: 'active', qty: 100 }],
      [],
      'Invoice Generated',
      [{ state: 'Invoice Generated', at: new Date('2026-12-02T15:30:00.000Z') }],
    );
    expect(notes.Packed).toEqual([
      { text: 'Direct GST invoice raised in Tally (no packing slip)', at: '2026-12-02T15:30:00.000Z' },
    ]);
  });
});
