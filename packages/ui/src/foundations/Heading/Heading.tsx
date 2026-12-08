import type { ReactNode } from 'react';
import styles from './Heading.module.css';

export interface HeadingProps {
  children: ReactNode;
}

// A screen-level title on the type scale, like an order number above its detail.
export function Heading({ children }: Readonly<HeadingProps>) {
  return <h2 className={styles.h2}>{children}</h2>;
}
