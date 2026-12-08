import { Fragment } from 'react';
import { SectionTitle } from '../../components/SectionTitle/SectionTitle';
import { Inline } from '../../foundations/Inline/Inline';
import { Stack } from '../../foundations/Stack/Stack';
import { DsSection } from '../parts/DsSection';
import { Swatch } from '../parts/Swatch';
import type { ThemeTokens } from '../values';
import styles from './sections.module.css';

export interface ColorsSectionProps {
  values: ThemeTokens;
}

export function ColorsSection({ values }: Readonly<ColorsSectionProps>) {
  const c = values.color;
  const surfaces = ['bgApp', 'bgSurface', 'bgSubtle', 'bgInset', 'border', 'borderStrong', 'headerBg', 'navActiveBg'] as const;
  const semantic = [
    ['Success', c.success, c.successBg],
    ['Pending / warning', c.pending, c.pendingBg],
    ['Info', c.info, c.infoBg],
    ['Error / destructive', c.error, c.errorBg],
  ] as const;
  return (
    <DsSection id="colors" number="02" title="Colors" sub="Click any swatch to copy its hex.">
      <Stack gap={18}>
        <div>
          <SectionTitle>Brand red scale</SectionTitle>
          <Inline gap={10} align="start">
            {Object.entries(c.brand).map(([step, hex]) => (
              <Swatch key={step} hex={hex} name={`red-${step}`} />
            ))}
          </Inline>
        </div>
        <div>
          <SectionTitle>Warm neutrals</SectionTitle>
          <Inline gap={10} align="start">
            {Object.entries(c.neutral).map(([step, hex]) => (
              <Swatch key={step} hex={hex} name={`neutral-${step}`} />
            ))}
          </Inline>
        </div>
        <div>
          <SectionTitle>Surfaces & lines — {values.name} theme</SectionTitle>
          <Inline gap={10} align="start">
            {surfaces.map((key) => (
              <Swatch key={key} hex={c[key]} name={key} />
            ))}
          </Inline>
        </div>
        <div>
          <SectionTitle>Semantic</SectionTitle>
          <Inline gap={10} align="start">
            {semantic.map(([name, fg, bg]) => (
              <Fragment key={name}>
                <Swatch hex={fg} name={name} />
                <Swatch hex={bg} name={`${name} bg`} />
              </Fragment>
            ))}
          </Inline>
          <div className={styles.colorsNote}>Success is always green, pending amber, info blue — never red. Red is reserved for brand and (deeper tone) errors.</div>
        </div>
      </Stack>
    </DsSection>
  );
}
