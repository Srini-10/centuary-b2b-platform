'use client';

import type { KeyboardEvent } from 'react';
import { Button } from '../Button/Button';
import { TextInput } from '../TextInput/TextInput';
import styles from './AddInput.module.css';

export interface AddInputProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onAdd: () => void;
  readonly placeholder?: string;
}

// A text box with an Add button beside it; Enter adds too.
export function AddInput({ value, onChange, onAdd, placeholder }: Readonly<AddInputProps>) {
  const enter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    onAdd();
  };
  return (
    <div className={styles.row}>
      <div className={styles.input}>
        <TextInput value={value} onChange={onChange} placeholder={placeholder} onKeyDown={enter} />
      </div>
      <Button variant="outline" icon="Plus" onClick={onAdd}>
        Add
      </Button>
    </div>
  );
}
