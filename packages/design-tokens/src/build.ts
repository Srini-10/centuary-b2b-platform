import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

type Mode = 'light' | 'dark';
type Scale = Record<string, string>;
type TypeSpec = { s: number; w: number; lh: number };
type Font = { family: string; display: string; wBody: number; wMed: number; wSemi: number; wBold: number; wKpi: number };
type Theme = {
  key: string;
  name: string;
  dark: boolean;
  font: Font;
  type: Record<string, TypeSpec>;
  color: Record<string, string | Scale>;
  radius: Record<string, number>;
  shadow: Record<string, string>;
  space: Record<string, number>;
  misc: Record<string, string | boolean>;
};
type StatusStyle = { icon: string; light: { fg: string; bg: string }; dark: { fg: string; bg: string } };
type TokenRow = { g: string; label: string; path: string; kind: 'color' | 'px' | 'font' | 'text' };
type Tokens = {
  themes: Record<string, Record<Mode, Theme>>;
  status: Record<string, Record<string, StatusStyle>>;
  sem: Record<Mode, Record<string, string>>;
  icons: string[];
  extra: { colors: Record<string, string>; shadows: Record<string, string> };
  overrides: { themes: Record<string, Partial<Record<Mode, unknown>>>; status: Record<string, Record<string, unknown>> };
  showcase: { icons: string[]; tokenRows: TokenRow[] };
};

const root = join(import.meta.dirname, '../../..');
const raw: Tokens = JSON.parse(readFileSync(join(import.meta.dirname, '../tokens.json'), 'utf8'));
const modes: Mode[] = ['light', 'dark'];

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const merge = <T>(target: T, patch: unknown): T =>
  isObject(target) && isObject(patch)
    ? (Object.fromEntries([...new Set([...Object.keys(target), ...Object.keys(patch)])].map((k) => [k, k in patch ? merge(target[k], patch[k]) : target[k]])) as T)
    : (patch as T);

// Overrides are the approved departures from the prototype (dark-mode contrast fixes); everything else must match it.
await assertPrototypeParity();
const tokens: Tokens = { ...raw, themes: merge(raw.themes, raw.overrides.themes), status: merge(raw.status, raw.overrides.status) };
const themeKeys = Object.keys(raw.themes);
const base = tokens.themes.professional!.light;

const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const camel = (s: string) => s[0]!.toLowerCase() + s.slice(1);
const weights = ['wBody', 'wMed', 'wSemi', 'wBold', 'wKpi'] as const;
const colorKeys = Object.keys(base.color).filter((k) => typeof base.color[k] === 'string');

// Design System comparison rows show the light Professional and Modern values, pre-formatted like the prototype table.
const showcaseRows = raw.showcase.tokenRows.map((row) => {
  const value = (theme: Theme) => {
    const v = row.path.split('.').reduce<unknown>((a, k) => (isObject(a) ? a[k] : undefined), theme);
    if (row.kind === 'px') return v === 999 ? 'pill' : `${v}px`;
    if (row.kind === 'font') return String(v).split(',')[0]!.replaceAll('"', '');
    return String(v);
  };
  return { group: row.g, label: row.label, kind: row.kind, professional: value(raw.themes.professional!.light), modern: value(raw.themes.modern!.light) };
});

async function assertPrototypeParity() {
  (globalThis as any).window = globalThis;
  const tokenScriptUrl = pathToFileURL(join(root, 'design/prototype/tokens-and-data.js')).href;
  await import(tokenScriptUrl);
  const z = (globalThis as any).CENTUARY;
  const plain = (value: unknown) => structuredClone(value);
  for (const key of Object.keys(raw.themes)) {
    for (const mode of modes) {
      if (!isDeepStrictEqual(plain(z.theme(key, mode === 'dark')), raw.themes[key]![mode]))
        throw new Error(`tokens.json themes.${key}.${mode} no longer matches the prototype`);
    }
  }
  const metas: Record<string, [Record<string, any>, Record<string, any>]> = {
    order: [z.STATE_META, z.STATE_META_DARK],
    pay: [z.PAY_META, z.PAY_META_DARK],
    sample: [z.SAMPLE_META, z.SAMPLE_META],
    pricelist: [z.PRICELIST_META, z.PRICELIST_META],
  };
  for (const [kind, [light, dark]] of Object.entries(metas))
    for (const [state, style] of Object.entries(raw.status[kind]!)) {
      const expected = { icon: light[state].icon, light: { fg: light[state].c, bg: light[state].bg }, dark: { fg: dark[state].c, bg: dark[state].bg } };
      if (!isDeepStrictEqual(expected, style)) throw new Error(`tokens.json status.${kind}.${state} no longer matches the prototype`);
    }
  if (!isDeepStrictEqual(plain(z.ICONS_USED), raw.showcase.icons) || !isDeepStrictEqual(plain(z.TOKEN_DOC), raw.showcase.tokenRows))
    throw new Error('tokens.json showcase no longer matches the prototype');
  const unknown = raw.showcase.icons.filter((n) => !raw.icons.includes(n));
  if (unknown.length) throw new Error(`showcase icons missing from the registry: ${unknown.join(', ')}`);
}

function write(path: string, content: string) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
  console.log(path);
}

function cssVars(theme: Theme, mode: Mode) {
  const lines = colorKeys.map((k) => {
    const val = theme.color[k];
    const colorStr = typeof val === 'string' ? val : '';
    return `--cz-color-${kebab(k)}: ${colorStr};`;
  });
  for (const [k, v] of Object.entries(theme.radius)) lines.push(`--cz-radius-${kebab(k)}: ${v}px;`);
  for (const [k, v] of Object.entries(theme.shadow)) lines.push(`--cz-shadow-${kebab(k)}: ${v};`);
  for (const [k, v] of Object.entries(theme.space)) lines.push(`--cz-space-${kebab(k)}: ${v}px;`);
  for (const w of weights) lines.push(`--cz-weight-${w.slice(1).toLowerCase()}: ${theme.font[w]};`);
  for (const [k, t] of Object.entries(theme.type))
    lines.push(`--cz-type-${k}-size: ${t.s}px;`, `--cz-type-${k}-weight: ${t.w};`, `--cz-type-${k}-lh: ${t.lh};`);
  for (const [kind, states] of Object.entries(tokens.status))
    for (const [state, style] of Object.entries(states))
      lines.push(`--cz-status-${kind}-${slug(state)}-fg: ${style[mode].fg};`, `--cz-status-${kind}-${slug(state)}-bg: ${style[mode].bg};`);
  for (const [k, v] of Object.entries(tokens.sem[mode])) lines.push(`--cz-sem-${kebab(k)}: ${v};`);
  return lines.map((l) => `  ${l}`).join('\n');
}

function emitCss() {
  const brand = base.color.brand as Scale;
  const neutral = base.color.neutral as Scale;
  const scales = [
    ...Object.entries(brand).map(([k, v]) => `  --cz-brand-${k}: ${v};`),
    ...Object.entries(neutral).map(([k, v]) => `  --cz-neutral-${k}: ${v};`),
    ...Object.entries(tokens.extra.colors).map(([k, v]) => `  --cz-extra-${kebab(k)}: ${v};`),
    ...Object.entries(tokens.extra.shadows).map(([k, v]) => `  --cz-extra-shadow-${kebab(k)}: ${v};`),
    `  --cz-font-family: ${base.font.family};`,
    `  --cz-font-display: ${base.font.display};`,
  ].join('\n');
  const blocks = [`/* GENERATED by packages/design-tokens — do not edit */`, `:root {\n${scales}\n}`];
  for (const key of themeKeys) {
    const selector = key === 'professional' ? `:root:not([data-theme]),\n:root[data-theme='professional']` : `:root[data-theme='${key}']`;
    blocks.push(
      `${selector} {\n${cssVars(tokens.themes[key]!.light, 'light')}\n}`,
      `:root[data-theme='${key}'][data-mode='dark'] {\n${cssVars(tokens.themes[key]!.dark, 'dark')}\n}`,
      `@media (prefers-color-scheme: dark) {\n  :root[data-theme='${key}'][data-mode='system'] {\n${cssVars(tokens.themes[key]!.dark, 'dark').replaceAll(/^/gm, '  ')}\n  }\n}`,
    );
  }
  write('packages/ui/src/theme/tokens.gen.css', blocks.join('\n\n') + '\n');
}

function emitTs() {
  const refs = (prefix: string, keys: string[]) => {
    const entries = keys.map((k) => `  ${JSON.stringify(k)}: 'var(--cz-${prefix}-${kebab(k)})',`).join('\n');
    return `{\n${entries}\n}`;
  };
  const type = Object.keys(base.type)
    .map((k) => `  ${k}: { size: 'var(--cz-type-${k}-size)', weight: 'var(--cz-type-${k}-weight)', lh: 'var(--cz-type-${k}-lh)' },`)
    .join('\n');
  const status = Object.entries(tokens.status)
    .map(([kind, states]) => {
      const rows = Object.entries(states)
        .map(([state, s]) => `    ${JSON.stringify(state)}: { icon: '${s.icon}', fg: 'var(--cz-status-${kind}-${slug(state)}-fg)', bg: 'var(--cz-status-${kind}-${slug(state)}-bg)' },`)
        .join('\n');
      return `  ${kind}: {\n${rows}\n  },`;
    })
    .join('\n');
  const values = Object.fromEntries(themeKeys.map((k) => [k, tokens.themes[k]]));
  const out = `// GENERATED by packages/design-tokens — do not edit
export const themeKeys = ${JSON.stringify(themeKeys)} as const;
export type ThemeKey = (typeof themeKeys)[number];
export type ThemeMode = 'light' | 'dark';

export const color = ${refs('color', colorKeys)} as const;
export const brand = ${refs('brand', Object.keys(base.color.brand as Scale))} as const;
export const neutral = ${refs('neutral', Object.keys(base.color.neutral as Scale))} as const;
export const radius = ${refs('radius', Object.keys(base.radius))} as const;
export const shadow = ${refs('shadow', Object.keys(base.shadow))} as const;
export const space = ${refs('space', Object.keys(base.space))} as const;
export const sem = ${refs('sem', Object.keys(tokens.sem.light))} as const;
export const extra = {
${[
  ...Object.keys(tokens.extra.colors).map((k) => `  ${k}: 'var(--cz-extra-${kebab(k)})',`),
  ...Object.keys(tokens.extra.shadows).map((k) => `  shadow${k[0]!.toUpperCase()}${k.slice(1)}: 'var(--cz-extra-shadow-${kebab(k)})',`),
].join('\n')}
} as const;
export const weight = ${refs('weight', weights.map((w) => w.slice(1).toLowerCase()))} as const;
export const font = { family: 'var(--cz-font-family)', display: 'var(--cz-font-display)' } as const;
export const type = {\n${type}\n} as const;
export const status = {\n${status}\n} as const;
export type StatusKind = keyof typeof status;

export const statusValues = ${JSON.stringify(tokens.status, null, 2)} as const;

export const misc = ${JSON.stringify(Object.fromEntries(themeKeys.map((k) => [k, tokens.themes[k]!.light.misc])), null, 2)} as const;
export const themeValues = ${JSON.stringify(values, null, 2)} as const;

export const showcase = {
  icons: ${JSON.stringify(raw.showcase.icons)},
  tokenRows: ${JSON.stringify(showcaseRows, null, 2).replaceAll('\n', '\n  ')},
} as const;
`;
  write('packages/ui/src/theme/tokens.gen.ts', out);
  const icons = `// GENERATED by packages/design-tokens — do not edit
import {
${tokens.icons.map((n) => `  ${n},`).join('\n')}
} from 'lucide-react';

export const icons = {
${tokens.icons.map((n) => `  ${n},`).join('\n')}
} as const;
export type IconName = keyof typeof icons;
`;
  write('packages/ui/src/foundations/icons.gen.ts', icons);
}

const parseRgba = (css: string): [string, string, string, string] | null => {
  const match = /^rgba\(([^)]+)\)$/.exec(css.trim());
  if (!match?.[1]) return null;
  const parts = match[1].split(',').map((p) => p.trim());
  if (parts.length !== 4 || parts.some((p) => !p)) return null;
  return [parts[0]!, parts[1]!, parts[2]!, parts[3]!];
};

const dartString = (value: string) => {
  const escaped = value.replace(/[\\'$]/g, (c) => `\\${c}`);
  return `'${escaped}'`;
};

const dartColor = (css: string) => {
  const rgba = parseRgba(css);
  if (!rgba) return `Color(0xFF${css.replace('#', '').toUpperCase()})`;
  const [r, g, b, a] = rgba;
  const hex = [Math.round(Number(a) * 255), r, g, b].map((c) => Number(c).toString(16).padStart(2, '0')).join('');
  return `Color(0x${hex.toUpperCase()})`;
};

// CSS blur b is a Gaussian with sigma b/2; Flutter derives sigma as 0.57735 * blurRadius + 0.5.
function dartShadow(css: string) {
  if (css === 'none') return 'const <BoxShadow>[]';
  const rgbaIdx = css.indexOf('rgba(');
  if (rgbaIdx === -1) throw new Error(`Unsupported shadow: ${css}`);
  const lengths = css.slice(0, rgbaIdx).trim().split(/\s+/).map((p) => p.replace('px', ''));
  const rgba = parseRgba(css.slice(rgbaIdx));
  if (!rgba || lengths.length < 3) throw new Error(`Unsupported shadow: ${css}`);
  const [x, y, blur, spread = '0'] = lengths;
  const [r, g, b, a] = rgba;
  const alpha = Math.round(Number(a) * 255).toString(16).padStart(2, '0');
  const rgb = [r, g, b].map((c) => Number(c).toString(16).padStart(2, '0')).join('');
  const radius = Math.max(0, (Number(blur) / 2 - 0.5) / 0.57735);
  return `const <BoxShadow>[BoxShadow(color: Color(0x${(alpha + rgb).toUpperCase()}), offset: Offset(${x}, ${y}), blurRadius: ${radius.toFixed(3)}, spreadRadius: ${spread})]`;
}

function dartFields(entries: [string, string][], type: string) {
  const fields = entries.map(([k]) => `  final ${type} ${camel(k)};`).join('\n');
  const params = entries.map(([k]) => `required this.${camel(k)}`).join(', ');
  return { fields, params };
}

function dartClass(name: string, keys: string[], type: string) {
  const { fields, params } = dartFields(keys.map((k) => [k, k]), type);
  return `class ${name} {\n  const ${name}({${params}});\n${fields}\n}`;
}

function dartInstance(theme: Theme) {
  const args = (entries: [string, string][]) => entries.map(([k, v]) => `${camel(k)}: ${v}`).join(', ');
  const color = args(colorKeys.map((k) => [k, dartColor(theme.color[k] as string)]));
  const radius = args(Object.entries(theme.radius).map(([k, v]) => [k, String(v)]));
  const shadow = args(Object.entries(theme.shadow).map(([k, v]) => [k, dartShadow(v)]));
  const space = args(Object.entries(theme.space).map(([k, v]) => [k, String(v)]));
  const font = args(weights.map((w) => [w, String(theme.font[w])]));
  const type = args(Object.entries(theme.type).map(([k, t]) => [k, `CzTypeSpec(${t.s}, ${t.w}, ${t.lh})`]));
  const m = theme.misc;
  return `CzTokens(
    key: CzThemeKey.${theme.key},
    name: '${theme.name}',
    dark: ${theme.dark},
    color: CzColorTokens(${color}),
    radius: CzRadiusTokens(${radius}),
    shadow: CzShadowTokens(${shadow.replaceAll('const <BoxShadow>', '<BoxShadow>')}),
    space: CzSpaceTokens(${space}),
    font: CzFontTokens(${font}),
    typography: CzTypeTokens(${type}),
    misc: CzMiscTokens(headerStyle: CzHeaderStyle.${m.headerStyle}, motif: CzMotif.${m.motif}, banner: ${m.banner}, statCardStyle: CzStatCardStyle.${m.statCardStyle}, timelineNode: CzTimelineNode.${m.timelineNode}, searchStyle: CzSearchStyle.${m.searchStyle}),
  )`;
}

// The type scale is named typography in Dart: ThemeExtension.type is the key ThemeData finds extensions by.
function emitDart() {
  const instances = themeKeys
    .flatMap((k) =>
      modes.map((mode) => {
        const modeSuffix = mode === 'light' ? 'Light' : 'Dark';
        return `  static const ${k}${modeSuffix} = ${dartInstance(tokens.themes[k]![mode])};`;
      }),
    )
    .join('\n\n');
  const scale = (name: string, s: Scale) => {
    const entries = Object.entries(s).map(([k, v]) => `${k}: ${dartColor(v)}`).join(', ');
    return `const ${name} = <int, Color>{${entries}};`;
  };
  const sem = (mode: Mode) => {
    const semSuffix = mode === 'light' ? 'Light' : 'Dark';
    const semEntries = Object.entries(tokens.sem[mode]).map(([k, v]) => `'${k}': ${dartColor(v)}`).join(', ');
    return `const czSem${semSuffix} = <String, Color>{${semEntries}};`;
  };
  const status = Object.entries(tokens.status)
    .map(([kind, states]) => {
      const rows = Object.entries(states)
        .map(([state, s]) => `    '${state}': CzStatusStyle(CzIcons.${camel(s.icon)}, CzStatusColors(${dartColor(s.light.fg)}, ${dartColor(s.light.bg)}), CzStatusColors(${dartColor(s.dark.fg)}, ${dartColor(s.dark.bg)})),`)
        .join('\n');
      return `  '${kind}': {\n${rows}\n  },`;
    })
    .join('\n');
  const out = `// GENERATED by packages/design-tokens — do not edit
// dart format off
import 'package:flutter/material.dart';

import '../foundations/cz_icons.g.dart';

enum CzThemeKey { ${themeKeys.join(', ')} }

enum CzHeaderStyle { flat, solid }

enum CzMotif { woven, none }

enum CzStatCardStyle { plain, tinted }

enum CzTimelineNode { outline, filled }

enum CzSearchStyle { quiet, prominent }

class CzTypeSpec {
  const CzTypeSpec(this.size, this.weight, this.height);
  final double size;
  final int weight;
  final double height;
}

${dartClass('CzColorTokens', colorKeys, 'Color')}

${dartClass('CzRadiusTokens', Object.keys(base.radius), 'double')}

${dartClass('CzShadowTokens', Object.keys(base.shadow), 'List<BoxShadow>')}

${dartClass('CzSpaceTokens', Object.keys(base.space), 'double')}

${dartClass('CzFontTokens', [...weights], 'int')}

${dartClass('CzTypeTokens', Object.keys(base.type), 'CzTypeSpec')}

class CzMiscTokens {
  const CzMiscTokens({required this.headerStyle, required this.motif, required this.banner, required this.statCardStyle, required this.timelineNode, required this.searchStyle});
  final CzHeaderStyle headerStyle;
  final CzMotif motif;
  final bool banner;
  final CzStatCardStyle statCardStyle;
  final CzTimelineNode timelineNode;
  final CzSearchStyle searchStyle;
}

class CzStatusColors {
  const CzStatusColors(this.fg, this.bg);
  final Color fg;
  final Color bg;
}

class CzStatusStyle {
  const CzStatusStyle(this.icon, this.light, this.dark);
  final CzIcons icon;
  final CzStatusColors light;
  final CzStatusColors dark;
}

@immutable
class CzTokens extends ThemeExtension<CzTokens> {
  const CzTokens({required this.key, required this.name, required this.dark, required this.color, required this.radius, required this.shadow, required this.space, required this.font, required this.typography, required this.misc});

  final CzThemeKey key;
  final String name;
  final bool dark;
  final CzColorTokens color;
  final CzRadiusTokens radius;
  final CzShadowTokens shadow;
  final CzSpaceTokens space;
  final CzFontTokens font;
  final CzTypeTokens typography;
  final CzMiscTokens misc;

${instances}

  static CzTokens of(CzThemeKey key, {required bool dark}) => switch (key) {
    ${themeKeys.map((k) => `CzThemeKey.${k} => dark ? ${k}Dark : ${k}Light,`).join('\n    ')}
  };

  @override
  CzTokens copyWith() => this;

  @override
  CzTokens lerp(covariant CzTokens? other, double t) => t < 0.5 || other == null ? this : other;
}

${scale('czBrand', base.color.brand as Scale)}

${scale('czNeutral', base.color.neutral as Scale)}

${sem('light')}

${sem('dark')}

const czStatus = <String, Map<String, CzStatusStyle>>{
${status}
};

abstract final class CzExtra {
${Object.entries(tokens.extra.colors).map(([k, v]) => `  static const ${k} = ${dartColor(v)};`).join('\n')}
${Object.entries(tokens.extra.shadows).map(([k, v]) => `  static const shadow${k[0]!.toUpperCase()}${k.slice(1)} = ${dartShadow(v).replace('const ', '')};`).join('\n')}
}

enum CzTokenKind { color, px, font, text }

class CzTokenRow {
  const CzTokenRow(this.group, this.label, this.kind, this.professional, this.modern);
  final String group;
  final String label;
  final CzTokenKind kind;
  final String professional;
  final String modern;
}

const czShowcaseIcons = <CzIcons>[${raw.showcase.icons.map((n) => `CzIcons.${camel(n)}`).join(', ')}];

const czShowcaseTokenRows = <CzTokenRow>[
${showcaseRows.map((r) => `  CzTokenRow(${[r.group, r.label].map(dartString).join(', ')}, CzTokenKind.${r.kind}, ${[r.professional, r.modern].map(dartString).join(', ')}),`).join('\n')}
];

const czShowcaseCardShadow = <CzThemeKey, (String, String)>{
${themeKeys.map((k) => `  CzThemeKey.${k}: (${modes.map((m) => dartString(tokens.themes[k]![m].shadow.card!)).join(', ')}),`).join('\n')}
};
`;
  write('packages/cz_ui/lib/src/theme/cz_tokens.g.dart', out);
  // Lucide ships strokes 2, 2.5 and 3 as separate fonts; each must stay a const IconData so release builds can tree-shake icons.
  const icons = `// GENERATED by packages/design-tokens — do not edit
// dart format off
import 'package:flutter/widgets.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

enum CzIcons {
${tokens.icons.map((n) => `  ${camel(n)}(LucideIcons.${camel(n)}, LucideIcons.${camel(n)}500, LucideIcons.${camel(n)}600),`).join('\n').replace(/,$/, ';')}

  const CzIcons(this.regular, this.bold, this.heavy);
  final IconData regular;
  final IconData bold;
  final IconData heavy;
}
`;
  write('packages/cz_ui/lib/src/foundations/cz_icons.g.dart', icons);
}

emitCss();
emitTs();
emitDart();
