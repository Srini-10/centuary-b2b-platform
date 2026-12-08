import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../../cx';
import type { StackGap } from '../Stack/Stack';
import styles from './Inline.module.css';

export interface InlineProps {
  gap?: StackGap;
  align?: 'start' | 'center' | 'end' | 'baseline' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between';
  nowrap?: boolean;
  children: ReactNode;
}

export function Inline({ gap = 10, align = 'center', justify = 'start', nowrap, children }: Readonly<InlineProps>) {
  return (
    <div className={cx(styles.inline, styles[`align-${align}`], styles[`justify-${justify}`], nowrap && styles.nowrap)} style={{ '--gap': `${gap}px` } as CSSProperties}>
      {children}
    </div>
  );
}
