import type { ReactNode } from 'react';
import styles from './InstructionStrip.module.css';

export interface InstructionStripProps {
  action?: ReactNode;
  children: ReactNode;
}

// The dashed brand strip under a quantity row: the mill instruction on the left, its action on the right.
export function InstructionStrip({ action, children }: Readonly<InstructionStripProps>) {
  return (
    <div className={styles.strip}>
      <span className={styles.text}>{children}</span>
      {action}
    </div>
  );
}
