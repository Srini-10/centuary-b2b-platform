'use client';

import * as Popover from '@radix-ui/react-popover';
import { type CSSProperties, useId, useState } from 'react';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import control from '../control.module.css';
import { useField } from '../Field/Field';
import panel from '../Popover/panel.module.css';
import styles from './Select.module.css';

export type SelectOption = string | { value: string; label: string };

export interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  error?: boolean;
  disabled?: boolean;
  width?: number;
  // Names the control when no Field label does.
  label?: string;
}

const normalize = (opt: SelectOption): { value: string; label: string } =>
  typeof opt === 'string' ? { value: opt, label: opt } : opt;

export function Select({ value, onChange, options, placeholder, error, disabled, width, label }: Readonly<SelectProps>) {
  const generatedId = useId();
  const field = useField();
  const listboxId = `${field?.id ?? generatedId}-listbox`;
  const invalid = error ?? field?.invalid ?? false;
  const [open, setOpen] = useState(false);

  const normalized = options.map(normalize);
  const items = placeholder ? [{ value: '', label: placeholder }, ...normalized] : normalized;
  const selected = items.find((o) => o.value === value);
  const display = selected?.label ?? placeholder ?? normalized[0]?.label ?? '';
  const hasValue = Boolean(value && selected);

  const pick = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  const step = (delta: 1 | -1) => {
    if (!items.length) return;
    const idx = items.findIndex((o) => o.value === value);
    const next = items[(idx + delta + items.length) % items.length];
    if (next) onChange(next.value);
  };

  return (
    <Popover.Root open={open && !disabled} onOpenChange={(next) => setOpen(next)}>
      <div className={cx(styles.wrap, disabled && styles.disabled)} style={width ? ({ '--w': `${width}px` } as CSSProperties) : undefined}>
        <Popover.Trigger asChild>
          <button
            id={field?.id}
            type="button"
            role="combobox"
            disabled={disabled}
            aria-expanded={open}
            aria-controls={listboxId}
            aria-invalid={invalid || undefined}
            aria-label={label}
            className={cx(control.control, panel.trigger, styles.trigger, hasValue && panel.filled, open && control.open, invalid && control.invalid)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                if (!open) setOpen(true);
                else step(1);
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                if (!open) setOpen(true);
                else step(-1);
              } else if (event.key === 'Escape' && open) {
                event.preventDefault();
                setOpen(false);
              }
            }}
          >
            <span className={panel.summary}>{display}</span>
            <span className={cx(styles.chevron, open && styles.chevronOpen)}>
              <Icon name="ChevronDown" size={16} />
            </span>
          </button>
        </Popover.Trigger>
      </div>
      <Popover.Portal>
        <Popover.Content id={listboxId} role="listbox" align="start" sideOffset={5} className={cx(panel.panel, styles.list)}>
          {items.map((option) => {
            const active = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                className={cx(styles.option, active && styles.selected)}
                onClick={() => pick(option.value)}
              >
                <span className={styles.label}>{option.label}</span>
                {active && (
                  <span className={styles.check}>
                    <Icon name="Check" size={14} />
                  </span>
                )}
              </button>
            );
          })}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
