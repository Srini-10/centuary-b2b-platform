import type { CSSProperties } from 'react';
import { Card } from '../../components/Card/Card';
import { DsSection } from '../parts/DsSection';
import { Spec } from '../parts/Spec';
import type { ThemeTokens } from '../values';
import styles from './sections.module.css';

const ROWS = [
  ['Display', 'display'],
  ['H1', 'h1'],
  ['H2', 'h2'],
  ['H3', 'h3'],
  ['H4', 'h4'],
  ['Body', 'body'],
  ['Caption', 'caption'],
  ['KPI numeral', 'kpi'],
] as const;

export interface TypeSectionProps {
  values: ThemeTokens;
}

export function TypeSection({ values }: Readonly<TypeSectionProps>) {
  return (
    <DsSection
      id="type"
      number="03"
      title="Typography"
      sub={
        <>
          {values.name} uses <b>Inter</b>. Professional pairs calm medium weights; Modern goes heavier with extra-large numerals.
        </>
      }
    >
      <Card>
        {ROWS.map(([label, key]) => {
          const spec = values.type[key];
          const size = { '--type-size': `${spec.s}px`, '--type-weight': spec.w, '--type-lh': spec.lh } as CSSProperties;
          return (
            <div key={key} className={styles.typeRow}>
              <div className={styles.typeLabel}>{label}</div>
              <div className={key === 'kpi' ? `${styles.specimen} ${styles.numeric}` : styles.specimen} style={size}>
                {key === 'kpi' ? '₹12,45,800' : 'Centuary Processing Mill'}
              </div>
              <Spec>
                {spec.s}px / {spec.w} / {spec.lh}
              </Spec>
            </div>
          );
        })}
      </Card>
    </DsSection>
  );
}
