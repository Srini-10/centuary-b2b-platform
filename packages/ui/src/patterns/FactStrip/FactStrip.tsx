import type { ReactNode } from 'react';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './FactStrip.module.css';

export interface FactItem {
  label: string;
  value: ReactNode;
}

export interface FactStripProps {
  facts: readonly FactItem[];
  note?: string;
}

// A quiet strip of labelled facts with a closing hint, like the order summary above a packing slip.
export function FactStrip({ facts, note }: Readonly<FactStripProps>) {
  return (
    <div className={styles.strip}>
      {facts.map((fact) => (
        <span key={fact.label}>
          <b className={styles.label}>{fact.label}</b> {fact.value}
        </span>
      ))}
      {note && (
        <span className={styles.note}>
          <Icon name="Info" size={12} />
          {note}
        </span>
      )}
    </div>
  );
}
