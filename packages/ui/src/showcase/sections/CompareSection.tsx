import { Fragment } from 'react';
import { Card } from '../../components/Card/Card';
import { cx } from '../../cx';
import { type ThemeKey, showcase } from '../../theme/tokens.gen';
import { DsSection } from '../parts/DsSection';
import styles from './sections.module.css';

type Row = (typeof showcase.tokenRows)[number];

interface ValueProps {
  row: Row;
  value: string;
}

function Value({ row, value }: Readonly<ValueProps>) {
  if (row.kind === 'color')
    return (
      <span className={styles.colorValue}>
        <span className={styles.colorDot} style={{ background: value }} />
        <span className={styles.mono}>{value}</span>
      </span>
    );
  return <span className={row.kind === 'font' ? styles.fontValue : styles.mono}>{value}</span>;
}

export interface CompareSectionProps {
  theme: ThemeKey;
}

export function CompareSection({ theme }: Readonly<CompareSectionProps>) {
  return (
    <DsSection
      id="compare"
      number="09"
      title="Theme comparison — Professional vs Modern"
      sub="Every switchable token, both values, one table. Colors, states, spacing grid, icons, copy and data are identical; only these tokens change."
    >
      <Card pad={0}>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                {['Token', 'Professional', 'Modern'].map((heading) => (
                  <th key={heading} className={styles.th}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {showcase.tokenRows.map((row, i) => (
                <Fragment key={row.label}>
                  {(i === 0 || showcase.tokenRows[i - 1]?.group !== row.group) && (
                    <tr>
                      <td colSpan={3} className={styles.groupCell}>
                        {row.group}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className={styles.labelCell}>{row.label}</td>
                    <td className={cx(styles.valueCell, theme === 'professional' && styles.active)}>
                      <Value row={row} value={row.professional} />
                    </td>
                    <td className={cx(styles.valueCell, theme === 'modern' && styles.active)}>
                      <Value row={row} value={row.modern} />
                    </td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className={styles.tableNote}>Highlighted column = currently active theme.</div>
      </Card>
    </DsSection>
  );
}
