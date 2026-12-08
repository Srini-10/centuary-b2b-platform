import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../../cx';
import type { StackGap } from '../Stack/Stack';
import styles from './Grid.module.css';

export interface GridProps {
  readonly min?: number;
  readonly columns?: number;
  readonly phoneColumns?: 1 | 2;
  readonly fill?: boolean;
  readonly stretch?: boolean;
  readonly gap?: StackGap;
  readonly children: ReactNode;
}

function getGridTemplate(columns?: number, fill?: boolean, min = 250): string {
  if (columns) {
    return `repeat(${columns}, minmax(0, 1fr))`;
  }
  const mode = fill ? 'auto-fill' : 'auto-fit';
  return `repeat(${mode}, minmax(min(${min}px, 100%), 1fr))`;
}

// Auto-fit columns no narrower than `min` (or a fixed count); fill keeps empty tracks so few cards don't stretch.
export function Grid({ min = 250, columns, phoneColumns = 1, fill, stretch, gap = 12, children }: Readonly<GridProps>) {
  const template = getGridTemplate(columns, fill, min);
  return (
    <div
      className={cx(styles.grid, stretch && styles.stretch, phoneColumns === 2 && styles.phonePairs)}
      style={{ '--template': template, '--gap': `${gap}px` } as CSSProperties}
    >
      {children}
    </div>
  );
}
