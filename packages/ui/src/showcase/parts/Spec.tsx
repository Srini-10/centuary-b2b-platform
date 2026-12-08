import type { ReactNode } from 'react';
import { cx } from '../../cx';
import styles from './parts.module.css';

export interface SpecProps {
  wrap?: boolean;
  children: ReactNode;
}

export function Spec({ wrap, children }: Readonly<SpecProps>) {
  return <span className={cx(styles.spec, wrap && styles.specWrap)}>{children}</span>;
}
