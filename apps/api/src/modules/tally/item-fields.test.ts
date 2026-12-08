import type { TallyStockMaster } from '@cz/contracts';
import { describe, expect, it } from 'vitest';
import { connectorAtLeast, itemRate, itemReorderLevel, itemSortNo, itemWidth } from './item-fields.js';

const item = (found: Partial<TallyStockMaster>): TallyStockMaster => ({
  guid: '91aa0000-00000001',
  masterId: 2,
  alterId: 20,
  name: 'Prince-91 (P)',
  aliases: [],
  partNo: '',
  sortNo: '',
  width: '',
  reorder: '',
  fields: {},
  prices: [],
  group: '',
  category: '',
  unit: 'Mtr',
  gstRate: 5,
  batchEnabled: false,
  description: '',
  ...found,
});

describe('The Sort No. and Dimension read off a Tally item', () => {
  it('takes the first name the platform asked for that the item carries', () => {
    const row = item({ fields: { 'UDF:SORTNO': '00001', DIMENSION: '145' } });
    expect(itemSortNo(row)).toBe('00001');
    expect(itemWidth(row)).toBe('145');
  });

  it('prefers a plain name over a user-defined one', () => {
    const row = item({ fields: { SORTNO: 'S-17', 'UDF:SORTNO': '00001' } });
    expect(itemSortNo(row)).toBe('S-17');
  });

  it('falls back to what the connector itself read, so a name it was never told still lands', () => {
    expect(itemSortNo(item({ sortNo: 'S-17', width: '91' }))).toBe('S-17');
    expect(itemWidth(item({ sortNo: 'S-17', width: '91' }))).toBe('91');
  });
});

describe('The Re-order Level read off a Tally item, which is the platform’s Stock benchmark', () => {
  it('reads the figure out of the quantity Tally writes with its unit', () => {
    expect(itemReorderLevel(item({ fields: { REORDERLEVEL: '1200.00 Mtr' } }))).toBe(1200);
    expect(itemReorderLevel(item({ fields: { 'UDF:REORDERLEVEL': '1,200' } }))).toBe(1200);
    expect(itemReorderLevel(item({ fields: { REORDERBASE: '850.00 Mtr' } }))).toBe(850);
  });

  it('falls back to what the connector itself read', () => {
    expect(itemReorderLevel(item({ reorder: '800' }))).toBe(800);
  });

  it('says nothing where the books hold no re-order level, so the catalogue’s own benchmark stands', () => {
    expect(itemReorderLevel(item({}))).toBeNull();
    expect(itemReorderLevel(item({ fields: { REORDERLEVEL: '$$NoQuantity' } }))).toBeNull();
    // A zero in Tally is its own "no level", not a benchmark of nothing.
    expect(itemReorderLevel(item({ fields: { REORDERLEVEL: '0' } }))).toBeNull();
  });
});

describe('The rate the platform follows for an item', () => {
  const prices = [
    { level: '', rate: 118, unit: 'Mtr', from: 0, to: 0, date: '2026-04-01' },
    { level: 'Dealer', rate: 108, unit: 'Mtr', from: 1000, to: 0, date: '2026-04-01' },
  ];

  it('follows the item’s own selling price when the platform wrote no level', () => {
    expect(itemRate(item({ prices }), '')).toEqual({ rate: 118, level: '' });
  });

  it('picks the latest effective date when multiple price list entries exist for the same level', () => {
    const dated = [
      { level: '', rate: 95, unit: 'Mtr', from: 0, to: 0, date: '2024-04-01' },
      { level: '', rate: 125.5, unit: 'Mtr', from: 0, to: 0, date: '2026-12-07' },
    ];
    expect(itemRate(item({ prices: dated }), '')).toEqual({ rate: 125.5, level: '' });
  });

  it('falls back to opening rate in fields when no price list is stored', () => {
    expect(itemRate(item({ prices: [], fields: { OPENINGRATE: '101.50/Mtrs' } }), '')).toEqual({ rate: 101.5, level: '' });
  });

  it('follows the level it was last written to, so a read answers the write rather than fighting it', () => {
    expect(itemRate(item({ prices }), 'Dealer')).toEqual({ rate: 108, level: 'Dealer' });
  });

  it('says nothing about a rate the books don’t hold, and never picks a level of its own', () => {
    expect(itemRate(item({ prices: [] }), '')).toBeNull();
    expect(itemRate(item({ prices: [{ level: 'Ex-mill', rate: 90, unit: 'Mtr', from: 0, to: 0, date: '' }] }), '')).toBeNull();
    expect(itemRate(item({ prices: [{ level: 'Dealer', rate: 0, unit: '', from: 0, to: 0, date: '' }] }), 'Dealer')).toBeNull();
  });
});

describe('The connector version an item sweep counts for', () => {
  it('accepts the first version that asks for the field names, and anything newer', () => {
    expect(connectorAtLeast('1.2.8', '1.2.8')).toBe(true);
    expect(connectorAtLeast('1.2.10', '1.2.8')).toBe(true);
    expect(connectorAtLeast('1.10.0', '1.2.8')).toBe(true);
  });

  it('refuses an older connector, or one that has not reported in yet', () => {
    expect(connectorAtLeast('1.2.7', '1.2.8')).toBe(false);
    expect(connectorAtLeast('1.1.20', '1.2.8')).toBe(false);
    expect(connectorAtLeast(null, '1.2.8')).toBe(false);
  });
});
