import type { ReactNode } from 'react';
import styles from './Overline.module.css';

export interface OverlineProps {
  children: ReactNode;
}

// Small spaced capitals that head a group inside a card or dialog ("DOCUMENTS & EDITS", "QUALITIES").
export function Overline({ children }: Readonly<OverlineProps>) {
  return <div className={styles.overline}>{children}</div>;
}
