'use client';

import { cx } from '../../cx';
import control from '../control.module.css';
import { useField } from '../Field/Field';
import styles from './TextArea.module.css';

export interface TextAreaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  error?: boolean;
}

export function TextArea({ value, onChange, placeholder, rows = 3, error }: Readonly<TextAreaProps>) {
  const field = useField();
  const invalid = error ?? field?.invalid ?? false;
  return (
    <textarea
      id={field?.id}
      value={value}
      rows={rows}
      placeholder={placeholder}
      aria-invalid={invalid || undefined}
      onChange={(event) => onChange(event.target.value)}
      className={cx(control.control, styles.area, invalid && control.invalid)}
    />
  );
}
