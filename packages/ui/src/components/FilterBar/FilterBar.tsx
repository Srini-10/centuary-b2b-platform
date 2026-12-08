import type { ReactNode } from 'react';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import styles from './FilterBar.module.css';

export interface FilterBarProps {
  children: ReactNode;
  active?: number;
  onReset?: () => void;
}

// Keeps every table's filters on one rhythm, with the active count and a reset.
export function FilterBar({ children, active = 0, onReset }: Readonly<FilterBarProps>) {
  return (
    <div className={styles.bar}>
      {children}
      {active > 0 && (
        <>
          <Badge tone="brand">
            {active} filter{active > 1 ? 's' : ''} on
          </Badge>
          <Button size="sm" variant="ghost" icon="RotateCcw" onClick={onReset}>
            Reset
          </Button>
        </>
      )}
    </div>
  );
}
