import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../../cx';
import type { StackGap } from '../Stack/Stack';
import styles from './Split.module.css';

export interface SplitProps {
  ratio: readonly [number, number];
  gap?: StackGap;
  // `start` keeps each column at its own height instead of matching the taller one.
  align?: 'stretch' | 'start';
  children: ReactNode;
}

// Two columns in the given ratio on desktop; phones and tablets stack them.
export function Split({ ratio, gap = 12, align = 'stretch', children }: Readonly<SplitProps>) {
  const columns = `minmax(0, ${ratio[0]}fr) minmax(0, ${ratio[1]}fr)`;
  return (
    <div className={cx(styles.split, align === 'start' && styles.start)} style={{ '--columns': columns, '--gap': `${gap}px` } as CSSProperties}>
      {children}
    </div>
  );
}
