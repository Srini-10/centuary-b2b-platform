'use client';

import { type CSSProperties, useState } from 'react';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import control from '../control.module.css';
import { useField } from '../Field/Field';
import styles from './TextInput.module.css';

export interface TextInputProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly type?: 'text' | 'password' | 'email' | 'tel' | 'number' | 'date';
  readonly placeholder?: string;
  readonly error?: boolean;
  readonly disabled?: boolean;
  readonly autoComplete?: string;
  readonly autoFocus?: boolean;
  readonly name?: string;
  readonly width?: number;
  readonly small?: boolean;
  readonly min?: number | string;
  readonly onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  readonly onBlur?: () => void;
}

export function TextInput({ value, onChange, type = 'text', error, width, small, ...rest }: Readonly<TextInputProps>) {
  const field = useField();
  const [reveal, setReveal] = useState(false);
  const password = type === 'password';
  const invalid = error ?? field?.invalid ?? false;
  const input = (
    <input
      {...rest}
      id={field?.id}
      type={password && reveal ? 'text' : type}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-invalid={invalid || undefined}
      className={cx(control.control, invalid && control.invalid, password && styles.password, width !== undefined && styles.sized, small && styles.small)}
      style={width ? ({ '--w': `${width}px` } as CSSProperties) : undefined}
    />
  );
  if (!password) return input;
  const label = reveal ? 'Hide password' : 'Show password';
  return (
    <div className={styles.wrap}>
      {input}
      <button type="button" className={styles.reveal} title={label} aria-label={label} onClick={() => setReveal(!reveal)}>
        <Icon name={reveal ? 'EyeOff' : 'Eye'} size={15} />
      </button>
    </div>
  );
}
