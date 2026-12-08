// A small reader for the XML TallyPrime returns: elements, attributes and text, nothing more exotic.
export interface XmlNode {
  name: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
}

const TOKEN = /<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([\w.:-]+)(?=[>\s])([^>]*)>|([^<]+)/g;
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const decode = (value: string) =>
  value.replaceAll(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, code: string) => {
    if (!code.startsWith('#')) return ENTITIES[code.toLowerCase()] ?? whole;
    const point = code[1]?.toLowerCase() === 'x' ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10);
    return Number.isFinite(point) ? String.fromCodePoint(point) : whole;
  });

function skipWs(text: string, pos: number): number {
  let i = pos;
  while (i < text.length && (text.codePointAt(i) ?? 0) <= 32) i++;
  return i;
}

function readAttrValue(attrText: string, start: number): { value: string; next: number } | null {
  const quote = attrText[start];
  if (quote !== '"' && quote !== "'") return null;
  let i = start + 1;
  while (i < attrText.length && attrText[i] !== quote) i++;
  const value = decode(attrText.slice(start + 1, i));
  return { value, next: i < attrText.length ? i + 1 : i };
}

function parseAttrs(attrText: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  if (!attrText) return attrs;
  let i = 0;
  const len = attrText.length;
  while (i < len) {
    i = skipWs(attrText, i);
    if (i >= len) break;
    const nameStart = i;
    while (i < len && attrText[i] !== '=' && (attrText.codePointAt(i) ?? 0) > 32) i++;
    const name = attrText.slice(nameStart, i);
    i = skipWs(attrText, i);
    if (i >= len || attrText[i] !== '=') break;
    i = skipWs(attrText, i + 1);
    if (i >= len) break;
    const parsed = readAttrValue(attrText, i);
    if (parsed) {
      attrs[name] = parsed.value;
      i = parsed.next;
    }
  }
  return attrs;
}

function stripCommentsAndPI(xml: string): string {
  return xml.replaceAll(/<!--[\s\S]*?-->/g, '').replaceAll(/<\?[\s\S]*?\?>/g, '');
}

// Tally sometimes writes control characters (&#4; and raw bytes) that XML doesn't allow; tab and line breaks stay.
// One pass over the string, not one array entry per character, so a large company's XML doesn't exhaust memory.
function clean(xml: string) {
  const stripped = stripCommentsAndPI(xml);
  const refs = stripped.replaceAll(/&#(?:x0*[0-8bcef]|x0*1[0-9a-f]|0*(?:[0-8]|1[124-9]|2\d|3[01]));/gi, '');
  // eslint-disable-next-line no-control-regex -- stripping exactly these control characters is the point
  return refs.replaceAll(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
}

function handleNodeMatch(
  stack: XmlNode[],
  match: RegExpExecArray,
): void {
  const [, cdata, closing, name, rawAttrs, text] = match;
  const parent = stack.at(-1)!;
  if (cdata !== undefined) {
    parent.text += cdata;
    return;
  }
  if (text !== undefined) {
    parent.text += decode(text);
    return;
  }
  if (!name) return;
  if (closing) {
    if (stack.length > 1 && parent.name === name) stack.pop();
    return;
  }
  const isSelfClosing = rawAttrs ? rawAttrs.trimEnd().endsWith('/') : false;
  const attrContent = isSelfClosing && rawAttrs ? rawAttrs.trimEnd().slice(0, -1) : (rawAttrs ?? '');
  const node: XmlNode = { name, attrs: parseAttrs(attrContent), children: [], text: '' };
  parent.children.push(node);
  if (!isSelfClosing) stack.push(node);
}

export function parseXml(xml: string): XmlNode {
  const root: XmlNode = { name: '#root', attrs: {}, children: [], text: '' };
  const stack = [root];
  for (const match of clean(xml).matchAll(TOKEN)) {
    handleNodeMatch(stack, match);
  }
  return root;
}

export const child = (node: XmlNode | undefined, name: string) => node?.children.find((c) => c.name === name);
export const all = (node: XmlNode | undefined, name: string) => node?.children.filter((c) => c.name === name) ?? [];
export const text = (node: XmlNode | undefined, name: string) => child(node, name)?.text.trim() ?? '';

// Every element of a name at any depth, such as each VOUCHER inside Tally's envelope.
export function find(node: XmlNode, name: string, found: XmlNode[] = []): XmlNode[] {
  for (const c of node.children) {
    if (c.name === name) found.push(c);
    else find(c, name, found);
  }
  return found;
}
