import type { ReactNode } from 'react';
import { cx } from '../../cx';
import styles from './RuledSection.module.css';

export interface RuledSectionProps {
  stacked?: boolean;
  flush?: boolean;
  dashed?: boolean;
  children: ReactNode;
}

// A block set off by a hairline rule: the lower part of a card, (stacked) the same inside a Stack's gap, (flush) a section of a stacked form, or (dashed) a card's closing tally.
export function RuledSection({ stacked, flush, dashed, children }: Readonly<RuledSectionProps>) {
  return <div className={cx(styles.section, stacked && styles.stacked, flush && styles.flush, dashed && styles.dashed)}>{children}</div>;
}
