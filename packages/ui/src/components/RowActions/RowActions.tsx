import type { ReactNode } from 'react';
import styles from './RowActions.module.css';

export interface RowActionsProps {
  children: ReactNode;
}

// Icon buttons at the end of a clickable table row; their clicks and keys stay out of the row's own handler.
export function RowActions({ children }: Readonly<RowActionsProps>) {
  return (
    <div
      role="toolbar"
      aria-label="Row actions"
      tabIndex={-1}
      className={styles.actions}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {children}
    </div>
  );
}
