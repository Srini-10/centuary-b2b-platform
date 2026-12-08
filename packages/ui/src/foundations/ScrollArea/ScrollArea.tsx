import type { CSSProperties, ReactNode } from 'react';
import styles from './ScrollArea.module.css';

export interface ScrollAreaProps {
  maxHeight: number;
  children: ReactNode;
}

export function ScrollArea({ maxHeight, children }: Readonly<ScrollAreaProps>) {
  return (
    <div className={styles.area} style={{ '--max-h': `${maxHeight}px` } as CSSProperties}>
      {children}
    </div>
  );
}
