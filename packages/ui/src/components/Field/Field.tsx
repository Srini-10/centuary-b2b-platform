'use client';

import { createContext, type ReactNode, useContext, useId, useMemo } from 'react';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './Field.module.css';

const FieldContext = createContext<{ id: string; invalid: boolean } | null>(null);

export const useField = () => useContext(FieldContext);

export interface FieldProps {
  label?: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  // Spans every column of a FormGrid.
  wide?: boolean;
  children: ReactNode;
}

export function Field({ label, hint, error, required, wide, children }: Readonly<FieldProps>) {
  const id = useId();
  const contextValue = useMemo(() => ({ id, invalid: Boolean(error) }), [id, error]);

  return (
    <div className={cx(styles.field, wide && styles.wide)}>
      {label && (
        <label className={styles.label} htmlFor={id}>
          {label}
          {required && <span className={styles.required}> *</span>}
        </label>
      )}
      <FieldContext value={contextValue}>{children}</FieldContext>
      {hint && !error && <div className={styles.hint}>{hint}</div>}
      {error && (
        <div className={styles.error} role="alert">
          <Icon name="AlertTriangle" size={12} />
          {error}
        </div>
      )}
    </div>
  );
}
