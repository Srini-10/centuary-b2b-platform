'use client';

import { useState } from 'react';
import { Icon } from '../../foundations/Icon/Icon';
import { Button } from '../Button/Button';
import { Field } from '../Field/Field';
import { TextInput } from '../TextInput/TextInput';
import styles from './OptionListEditor.module.css';

export interface OptionListEditorProps<T extends string | number> {
  label: string;
  values: readonly T[];
  onChange: (values: T[]) => void;
  numeric?: boolean;
}

// The product form's variant lists: removable chips plus an "Add option" input; repeats are refused.
export function OptionListEditor<T extends string | number>({ label, values, onChange, numeric }: Readonly<OptionListEditorProps<T>>) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const add = () => {
    const value = (numeric ? Number(draft) : draft.trim()) as T;
    if (!value) return;
    if (values.some((existing) => String(existing).toLowerCase() === String(value).toLowerCase())) return setError(`${value} is already in the list`);
    onChange([...values, value]);
    setDraft('');
    setError('');
  };
  return (
    <Field label={label} error={error}>
      <div className={styles.row}>
        {values.map((value, index) => (
          <span key={`${value}-${index}`} className={styles.chip}>
            {value}
            <button type="button" className={styles.remove} aria-label={`Remove ${value}`} onClick={() => onChange(values.filter((_, i) => i !== index))}>
              <Icon name="X" size={12} />
            </button>
          </span>
        ))}
        <span className={styles.draft}>
          <TextInput value={draft} onChange={setDraft} placeholder={numeric ? 'Add value' : 'Add option'} small />
        </span>
        <Button size="sm" variant="outline" icon="Plus" onClick={add}>
          Add
        </Button>
      </div>
    </Field>
  );
}
