import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TallyPrice } from '@cz/contracts';
import { type PriceShape, itemPrices, priceShape } from './item-prices.ts';
import { find, parseXml, type XmlNode } from './xml.ts';

// Kept here rather than taken from the import writer, which uses this module.
const esc = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// The three item fields the platform owns that a customised Tally keeps as fields of its own naming: its Sort No., its
// Dimension and its Re-order Level (the platform's Stock benchmark).
export type LabelledField = 'sortNo' | 'width' | 'reorder';
export type ItemLabels = Record<LabelledField, readonly string[]>;

// What the item screen shows them as when the platform has said nothing yet.
export const DEFAULT_ITEM_LABELS: ItemLabels = {
  sortNo: ['Sort No', 'Sort Number'],
  width: ['Dimension', 'Dimensions', 'Width'],
  reorder: ['Re-order Level', 'Reorder Level', 'Re Order Level', 'Re-order Qty', 'ReorderBase', 'REORDERBASE', 'REORDERLEVEL', '$$ReorderLevel'],
};

// How one Tally stores a labelled field: the list element and the value inside it, with the attributes Tally gave them, so a
// write hands Tally back exactly the shape it exported.
export interface FieldShape {
  list: string;
  listAttrs: Record<string, string>;
  value: string;
  valueAttrs: Record<string, string>;
}
export type CompanyShapes = Partial<Record<LabelledField, FieldShape>> & { price?: PriceShape };

// The labels to read a Tally's item masters with: the platform names them on every check-in, and any field it doesn't name
// — a platform older than this field — keeps the connector's own wording rather than reading nothing.
export const labelsFor = (sent?: Partial<ItemLabels>): ItemLabels => ({
  sortNo: sent?.sortNo?.length ? sent.sortNo : DEFAULT_ITEM_LABELS.sortNo,
  width: sent?.width?.length ? sent.width : DEFAULT_ITEM_LABELS.width,
  reorder: sent?.reorder?.length ? sent.reorder : DEFAULT_ITEM_LABELS.reorder,
});

// "Sort No.", "SORTNO" and "`SortNo`" are the same label to a reader, so they are to the match.
const plain = (label: string) => label.toLowerCase().replace(/[^a-z0-9]/g, '');
const firstText = (node: XmlNode): string => node.text.trim() || node.children.map(firstText).find(Boolean) || '';

// A label matches when it holds the wanted words ("Sort No. (Item)" holds "Sort No"); the platform can also name a field by
// its element, such as an unlabelled UDF:_UDF_1003, which is how a Tally that exports no label is still read.
// Only a screen label is matched loosely: an element name must match exactly, or a standard field that merely contains
// the words would be taken for it.
function fieldOf(labels: ItemLabels, loose: boolean, ...candidates: string[]): LabelledField | undefined {
  const keys = candidates.map(plain).filter(Boolean);
  return (Object.keys(labels) as LabelledField[]).find((field) =>
    labels[field].some((wanted) => {
      const want = plain(wanted);
      return want.length > 0 && keys.some((key) => key === want || (loose && key.length > want.length && key.includes(want)));
    }),
  );
}

const bare = (name: string) => name.replace(/\.LIST$/, '');

export interface LabelledValues {
  values: Partial<Record<LabelledField, string>>;
  shapes: CompanyShapes;
}

// The labelled values one item carries. A user-defined field arrives as a list named by its TDL with the screen's label in
// DESC; a field Tally knows natively arrives as a plain element. Both are matched by label, never by a guessed element name.
function readReorderFromLists(item: XmlNode): { value: string; shape: FieldShape } | null {
  for (const listName of ['REORDERBASE.LIST', 'REORDERLEVEL.LIST']) {
    const list = item.children.find((c) => c.name === listName);
    if (!list) continue;
    const rNode = list.children.find((c) => c.name === 'REORDERLEVEL' || c.name === 'REORDERQTY') ?? list.children[0];
    if (rNode?.text.trim()) {
      return {
        value: rNode.text.trim(),
        shape: { list: list.name, listAttrs: list.attrs, value: rNode.name, valueAttrs: rNode.attrs },
      };
    }
  }
  return null;
}

export function labelledValues(item: XmlNode, labels: ItemLabels): LabelledValues {
  const out: LabelledValues = { values: {}, shapes: {} };
  for (const node of item.children) {
    const isList = node.name.endsWith('.LIST');
    const field = fieldOf(labels, true, node.attrs.DESC ?? '') ?? fieldOf(labels, false, bare(node.name), bare(node.name).replace(/^UDF:/, ''));
    if (!field || out.values[field]) continue;
    const inner = isList ? node.children[0] : undefined;
    const value = (inner ? firstText(inner) : node.text).trim();
    if (isList && inner) out.shapes[field] = { list: node.name, listAttrs: node.attrs, value: inner.name, valueAttrs: inner.attrs };
    if (value) out.values[field] = value;
  }
  if (!out.values.reorder) {
    const reorder = readReorderFromLists(item);
    if (reorder) {
      out.values.reorder = reorder.value;
      out.shapes.reorder = reorder.shape;
    }
  }
  return out;
}

export const stockMastersEnvelope = (company: string, type = 'Stock Items') => {
  const companyTag = company ? `<SVCURRENTCOMPANY>${esc(company)}</SVCURRENTCOMPANY>` : '';
  return `<ENVELOPE><HEADER><TALLYREQUEST>Export Data</TALLYREQUEST></HEADER><BODY><EXPORTDATA><REQUESTDESC><REPORTNAME>List of Accounts</REPORTNAME><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>${companyTag}<ACCOUNTTYPE>${type}</ACCOUNTTYPE></STATICVARIABLES></REQUESTDESC></EXPORTDATA></BODY></ENVELOPE>`;
};

const MAX_SEEN = 200;
export function fieldsSeen(items: XmlNode[]) {
  const seen = new Map<string, string>();
  const walk = (node: XmlNode, path: string, depth: number) => {
    for (const c of node.children) {
      const desc = c.attrs.DESC ? ` [${c.attrs.DESC.replaceAll('`', '')}]` : '';
      const prefix = path ? `${path}/` : '';
      const here = `${prefix}${c.name}${desc}`;
      const value = c.text.trim();
      if (value && !seen.has(here) && seen.size < MAX_SEEN) seen.set(here, value.slice(0, 40));
      if (depth < 4) walk(c, here, depth + 1);
    }
  };
  for (const item of items) walk(item, '', 0);
  return [...seen].map(([path, value]) => `${path} = ${value}`.slice(0, 200));
}

// The labelled values of every item in the export, by GUID and by name, the shapes the company stores them in, and the
// rates each item holds — which the platform writes back to the same level it reads.
export function readLabelled(xml: string, labels: ItemLabels) {
  const byKey = new Map<string, LabelledValues['values']>();
  const prices = new Map<string, TallyPrice[]>();
  const shapes: CompanyShapes = {};
  const items = find(parseXml(xml), 'STOCKITEM').filter((item) => item.children.length);
  for (const item of items) {
    const found = labelledValues(item, labels);
    for (const field of Object.keys(found.shapes) as LabelledField[]) shapes[field] ??= found.shapes[field];
    const guid = item.children.find((c) => c.name === 'GUID')?.text.trim();
    const name = (item.attrs.NAME ?? item.children.find((c) => c.name === 'NAME')?.text ?? '').trim();
    const held = itemPrices(item);
    if (guid) byKey.set(`guid:${guid}`, found.values);
    if (name) byKey.set(`name:${name.toLowerCase()}`, found.values);
    if (held.length) {
      if (guid) prices.set(`guid:${guid}`, held);
      if (name) prices.set(`name:${name.toLowerCase()}`, held);
    }
  }
  return { byKey, shapes, prices, price: priceShape(items), seen: { items: items.length, entries: fieldsSeen(items) } };
}

const attrs = (values: Record<string, string>) =>
  Object.entries(values)
    .map(([key, value]) => ` ${key}="${esc(value)}"`)
    .join('');

// A labelled field written back in the shape the company exported it in; blank writes nothing, so Tally keeps its value.
export function shapedXml(shape: FieldShape | undefined, value: string) {
  if (!shape || !value.trim()) return '';
  return `<${shape.list}${attrs(shape.listAttrs)}><${shape.value}${attrs(shape.valueAttrs)}>${esc(value)}</${shape.value}></${shape.list}>`;
}

// What each company's Tally was last seen to store these fields as, kept beside the connector so a write needs no read first.
export class ShapeStore {
  private readonly file: string;

  constructor(file: string) {
    this.file = file;
  }

  static in(dir: string) {
    return new ShapeStore(join(dir, 'item-fields.json'));
  }

  private all(): Record<string, CompanyShapes> {
    try {
      return JSON.parse(readFileSync(this.file, 'utf8')) as Record<string, CompanyShapes>;
    } catch {
      return {};
    }
  }

  get(company: string): CompanyShapes {
    return this.all()[company] ?? {};
  }

  set(company: string, shapes: CompanyShapes) {
    if (!Object.keys(shapes).length) return;
    const all = this.all();
    all[company] = { ...all[company], ...shapes };
    try {
      writeFileSync(this.file, JSON.stringify(all, null, 2));
    } catch {
      // A read-only folder only costs the write-back until the next read.
    }
  }
}
