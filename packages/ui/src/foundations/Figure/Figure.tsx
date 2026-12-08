import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../../cx';
import type { TextSize } from '../Text/Text';
import styles from './Figure.module.css';

export interface FigureProps {
  weight?: 'regular' | 'semi' | 'bold';
  tone?: 'text' | 'primary' | 'mid' | 'soft' | 'pending' | 'success';
  hero?: boolean;
  // Sits at form-control height beside inputs, like a computed line value.
  control?: boolean;
  size?: TextSize;
  children: ReactNode;
}

// Money and counts in tabular figures; hero is the big outstanding total, four pixels above the KPI numeral.
export function Figure({ weight = 'regular', tone = 'text', hero, control, size, children }: Readonly<FigureProps>) {
  const sized = size ? ({ '--size': `${size}px` } as CSSProperties) : undefined;
  return (
    <span className={cx(styles.figure, styles[weight], styles[tone], hero && styles.hero, control && styles.control, size && styles.sized)} style={sized}>
      {children}
    </span>
  );
}
