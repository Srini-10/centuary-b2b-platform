import type { TallyStockMaster } from '@cz/contracts';

// What a Tally calls an item's Sort No., Dimension and Re-order Level differs between builds and local customisations, so
// the platform names every one worth asking for. Tally ignores a name it doesn't hold, so asking for all of them costs
// nothing, and adding a name here reaches every connector already on a client's PC on its next check-in — no reinstall.
export const STOCK_ITEM_FIELDS = [
  'SORTNO',
  'SORTNUMBER',
  'SORT_NO',
  'SORTNO1',
  'UDF:SORTNO',
  'DIMENSION',
  'DIMENSIONS',
  'DIMENSION1',
  'WIDTH',
  'UDF:DIMENSION',
  'REORDERLEVEL',
  'REORDERQTY',
  'REORDER_LEVEL',
  'UDF:REORDERLEVEL',
  'REORDERBASE.*',
  'REORDERBASE.LIST',
  'REORDERLEVEL.LIST.*',
  'REORDERLEVEL.LIST',
  'OPENINGRATE',
  'OPENINGBALANCE',
  'OPENINGVALUE',
  'BASICRATEOFSALE',
];

// The labels Tally's item screen shows these three under. A customised Tally keeps them as user-defined fields of its own
// naming, which no field name above reaches; the connector finds them by this label in Tally's masters export instead.
// The client's Tally keeps the first two as CenturySortNo and CenturyDim, as its masters export showed on 2026-10-30.
export const ITEM_LABELS = {
  sortNo: ['CenturySortNo', 'Sort No', 'Sort Number', 'Sort No.'],
  width: ['CenturyDim', 'Dimension', 'Dimensions', 'Width'],
  reorder: ['Re-order Level', 'Reorder Level', 'Re Order Level', 'Re-order Qty', 'ReorderBase', 'REORDERBASE', 'REORDERLEVEL', '$$ReorderLevel'],
};

// The names each platform field is known by, most likely first.
const SORT_NO_NAMES = ['SORTNO', 'SORTNUMBER', 'SORT_NO', 'SORTNO1', 'UDF:SORTNO'];
const WIDTH_NAMES = ['DIMENSION', 'DIMENSIONS', 'DIMENSION1', 'WIDTH', 'UDF:DIMENSION'];
const REORDER_NAMES = ['REORDERLEVEL', 'REORDERQTY', 'REORDER_LEVEL', 'UDF:REORDERLEVEL', 'REORDERBASE'];

// The first connector that reads an item's Sort No., Dimension and Re-order Level by their label as well as by the
// platform's field names, and every rate the item holds. An older connector's item pass does not count as covering them, so
// a company keeps sweeping its items until one that does runs — otherwise the platform would set a benchmark or price from
// fields it was never told.
export const ITEM_FIELDS_MIN_VERSION = '1.2.15';

// Whether the connector version that reported in is this one or newer.
export function connectorAtLeast(version: string | null | undefined, floor: string) {
  const parts = (value: string) => value.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const have = parts(version ?? '');
  const want = parts(floor);
  for (let i = 0; i < Math.max(have.length, want.length); i++) {
    const [a, b] = [have[i] ?? 0, want[i] ?? 0];
    if (a !== b) return a > b;
  }
  return true;
}

// Tally's element names are not case-sensitive, so neither is the match.
function fieldOf(item: TallyStockMaster, names: readonly string[]) {
  const held = Object.entries(item.fields);
  return names.map((name) => held.find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1] ?? '').find(Boolean) ?? '';
}

// The item's Sort No. as the books hold it, which the catalogue shows as the product's Sort no. The connector's own
// reading is only the fallback: a name a connector doesn't know still arrives in its field list.
export function itemSortNo(item: TallyStockMaster) {
  return (fieldOf(item, SORT_NO_NAMES) || item.sortNo).trim();
}

// The item's Dimension as the books hold it, kept as Tally's free text; the catalogue reads the number out of it.
export function itemWidth(item: TallyStockMaster) {
  return (fieldOf(item, WIDTH_NAMES) || item.width).trim();
}

// The item's Re-order Level as the books hold it — the platform's Stock benchmark. Tally sometimes writes a quantity with
// its unit after the figure, so the figure is read out of the text. Nothing readable there, or a zero there, says nothing
// about the benchmark: it is the office's own to clear in Tally, not an instruction to wipe the catalogue.
export function itemReorderLevel(item: TallyStockMaster): number | null {
  const held = Object.entries(item.fields);
  const reorderField = held.find(([k]) => /reorder/i.test(k))?.[1] ?? '';
  const text = (fieldOf(item, REORDER_NAMES) || reorderField || item.reorder).replaceAll(',', '').trim();
  const figure = /\d+(?:\.\d+)?/.exec(text);
  if (!figure) return null;
  const qty = Math.round(Number(figure[0]));
  return qty > 0 ? qty : null;
}

// The rate the platform follows for this item: the price level it was last written to, or the item's own selling price when
// the books hold one. A rate held only under named levels the platform never wrote is left for the office to choose —
// picking one of them by order of appearance would set a product's price from a level nobody asked for.
export function itemRate(item: TallyStockMaster, level: string): { rate: number; level: string } | null {
  const held = item.prices;
  const wanted = level.trim();
  const matching = held.filter((price) => (wanted ? price.level.trim() === wanted : !price.level.trim()) && price.rate > 0);
  // Pick the latest dated entry when Tally holds multiple historical price list rows for the same level.
  const chosen = matching.reduce<(typeof matching)[number] | undefined>(
    (best, cur) => (!best || cur.date >= best.date ? cur : best),
    undefined,
  );
  if (chosen && chosen.rate > 0) return { rate: chosen.rate, level: chosen.level.trim() };
  if (!wanted) {
    const entries = Object.entries(item.fields);
    const rateField = entries.find(([k]) => /openingrate|basicrate/i.test(k))?.[1] ?? '';
    const match = /\d+(?:\.\d+)?/.exec(rateField.replaceAll(',', ''));
    if (match) {
      const rate = Number(match[0]);
      if (rate > 0) return { rate, level: '' };
    }
  }
  return null;
}
