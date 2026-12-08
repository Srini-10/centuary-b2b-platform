import type { ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './Checkbox.module.css';

export interface CheckboxProps {
  on: boolean;
  onChange: (on: boolean) => void;
  label?: ReactNode;
}

export function Checkbox({ on, onChange, label }: Readonly<CheckboxProps>) {
  return (
    <label className={styles.row}>
      <input
        type="checkbox"
        checked={on}
        onChange={(event) => onChange(event.target.checked)}
        className={styles.srOnly}
      />
      <span className={cx(styles.box, on && styles.on)} aria-hidden="true">
        {on && <Icon name="Check" size={12} strokeWidth={3.2} />}
      </span>
      {label && <span className={styles.label}>{label}</span>}
    </label>
  );
}
