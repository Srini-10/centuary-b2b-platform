import type { TallyPrice } from '@cz/contracts';
import { type XmlNode, text } from './xml.ts';

// Tally keeps an item's rates in dated lists of its own: the item's selling price under StandardPriceList, and each price
// level the books set up under FullPriceList, with the quantity slab that rate applies to inside it. A purchase rate
// (StandardCostList) is not the platform's price, so it stays where it is. Tally names every list with a trailing ".LIST",
// so the kind of list is read off the part before it.
const bare = (name: string) => name.replace(/\.LIST$/i, '');
const isRateList = (name: string) => /pricelist$/i.test(bare(name));
const isCostList = (name: string) => /costlist$/i.test(bare(name));

const day = (value: string) => (/^\d{8}$/.test(value) ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}` : value.slice(0, 10));
const num = (value: string) => Number.parseFloat(value.replaceAll(',', '').replaceAll('(-)', '-')) || 0;

// "118.00/Mtr" is the rate and the unit it is quoted in; a plain "118" carries no unit of its own.
const rateOf = (value: string) => {
  const [rate, unit = ''] = value.split('/');
  return { rate: num(rate ?? ''), unit: unit.trim() };
};

// The first child under any of these names, for the element a Tally labels differently from build to build.
const first = (node: XmlNode | undefined, names: string[]) => node?.children.find((c) => names.includes(c.name));
const listsOf = (node: XmlNode, names: string[]) => node.children.filter((c) => names.includes(c.name));

const LEVEL_LISTS = ['PRICELEVELLIST.LIST', 'PRICELIST.LIST'];
const LEVEL_NAMES = ['PRICELEVEL', 'NAME'];
const DATE_NAMES = ['DATE', 'FROMDATE'];

function collectRateListPrices(list: XmlNode, found: TallyPrice[]): void {
  const date = day(text(list, 'DATE') || text(list, 'FROMDATE'));
  const level = text(list, 'PRICELEVEL');
  const slabs = listsOf(list, LEVEL_LISTS);
  if (!slabs.length) {
    const { rate, unit } = rateOf(text(list, 'RATE'));
    if (rate > 0) found.push({ level, rate, unit, from: 0, to: 0, date });
    return;
  }
  for (const entry of slabs) {
    const { rate, unit } = rateOf(text(entry, 'RATE'));
    if (rate > 0) {
      found.push({ level, rate, unit, from: num(text(entry, 'STARTINGFROM')), to: num(text(entry, 'ENDINGAT')), date });
    }
  }
}

// Every rate one item holds, as the platform reads it: the level's name (empty for the item's own selling price), the slab,
// and the date the rate takes effect.
export function itemPrices(item: XmlNode): TallyPrice[] {
  const found: TallyPrice[] = [];
  for (const list of item.children.filter((c) => isRateList(c.name) && !isCostList(c.name))) {
    collectRateListPrices(list, found);
  }
  // When an item holds no dedicated price lists, fall back to its opening rate, basic rate of sale, or rate.
  if (!found.length) {
    const rawRate = text(item, 'OPENINGRATE') || text(item, 'BASICRATEOFSALE') || text(item, 'RATE');
    if (rawRate) {
      const { rate, unit } = rateOf(rawRate);
      if (rate > 0) found.push({ level: '', rate, unit, from: 0, to: 0, date: '' });
    }
  }
  return found.slice(0, 50);
}

// How this Tally nests an item's rates, kept so a write hands back the shape the books exported.
export interface PriceShape {
  // The item's own selling price: its list, and the elements for the effective date and the rate inside it.
  standard?: { list: string; date: string; rate: string };
  // A named price level: its list, the element naming the level, the slab list, and the rate inside that list.
  level?: { list: string; date: string; name: string; slab: string; rate: string };
}

function collectItemPriceShape(item: XmlNode, shape: PriceShape): void {
  for (const list of item.children.filter((c) => isRateList(c.name) && !isCostList(c.name))) {
    const date = first(list, DATE_NAMES)?.name ?? 'DATE';
    const name = first(list, LEVEL_NAMES);
    const rate = first(list, ['RATE']);
    if (!name) {
      if (rate && !shape.standard) shape.standard = { list: list.name, date, rate: rate.name };
      continue;
    }
    const inside = listsOf(list, LEVEL_LISTS)[0];
    const levelRate = first(inside, ['RATE']) ?? (inside ? undefined : rate);
    if (levelRate && !shape.level) shape.level = { list: list.name, date, name: name.name, slab: inside?.name ?? list.name, rate: levelRate.name };
  }
}

export function priceShape(items: readonly XmlNode[]): PriceShape {
  const shape: PriceShape = {};
  for (const item of items) {
    collectItemPriceShape(item, shape);
    if (shape.standard && shape.level) break;
  }
  return shape;
}

export function priceXml(shape: PriceShape | undefined, rate: number, unit: string, level: string, isoDay: string): string {
  if (rate <= 0) return '';
  const date = isoDay.replaceAll('-', '').slice(0, 8);
  const unitSuffix = unit.trim() ? `/${unit.trim()}` : '';
  const value = `${rate.toFixed(2)}${unitSuffix}`;
  if (level.trim()) {
    const l = shape?.level ?? { list: 'FULLPRICELIST.LIST', date: 'DATE', name: 'PRICELEVEL', slab: 'PRICELEVELLIST.LIST', rate: 'RATE' };
    return `<${l.list}><${l.date}>${date}</${l.date}><${l.name}>${level.trim()}</${l.name}><${l.slab}><${l.rate}>${value}</${l.rate}></${l.slab}></${l.list}>`;
  }
  const s = shape?.standard ?? { list: 'STANDARDPRICELIST.LIST', date: 'DATE', rate: 'RATE' };
  return `<${s.list}><${s.date}>${date}</${s.date}><${s.rate}>${value}</${s.rate}></${s.list}>`;
}
