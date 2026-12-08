'use client';

import * as Popover from '@radix-ui/react-popover';
import { type CSSProperties, useId, useRef, useState } from 'react';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import control from '../control.module.css';
import { useField } from '../Field/Field';
import panel from '../Popover/panel.module.css';
import styles from './SearchSelect.module.css';

export interface SearchSelectOption {
  value: string;
  label: string;
  sub?: string;
  right?: string;
}

export interface SearchSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly SearchSelectOption[];
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  width?: number;
}

// Typing filters the list; Enter takes the first match. Closed, the field shows the chosen label.
export function SearchSelect({
  value,
  onChange,
  options,
  placeholder = 'Type to search',
  emptyText = 'No matches',
  disabled,
  width,
}: Readonly<SearchSelectProps>) {
  const generatedId = useId();
  const field = useField();
  const listboxId = `${field?.id ?? generatedId}-listbox`;
  const anchor = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((option) => option.value === value);
  const shown = options.filter((option) => !query || `${option.label} ${option.sub ?? ''}`.toLowerCase().includes(query.toLowerCase()));
  const close = () => {
    setOpen(false);
    setQuery('');
  };
  const pick = (next: string) => {
    onChange(next);
    close();
  };
  return (
    <Popover.Root open={open && !disabled} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <Popover.Anchor asChild>
        <div ref={anchor} className={cx(styles.wrap, disabled && styles.disabled)} style={width ? ({ '--w': `${width}px` } as CSSProperties) : undefined}>
          <input
            id={field?.id}
            role="combobox"
            aria-controls={listboxId}
            aria-expanded={open}
            aria-autocomplete="list"
            disabled={disabled}
            value={open ? query : (selected?.label ?? '')}
            placeholder={open && selected ? selected.label : placeholder}
            className={cx(control.control, styles.input, open && control.open)}
            onFocus={() => {
              setOpen(true);
              setQuery('');
            }}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && shown[0]) {
                event.preventDefault();
                pick(shown[0].value);
                event.currentTarget.blur();
              }
              if (event.key === 'Escape') close();
            }}
          />
          <span className={styles.icon}>
            <Icon name={open ? 'Search' : 'ChevronDown'} size={15} />
          </span>
        </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          id={listboxId}
          role="listbox"
          align="start"
          sideOffset={5}
          className={cx(panel.panel, styles.list)}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => anchor.current?.contains(event.target as Node) && event.preventDefault()}
        >
          {shown.length === 0 ? (
            <div className={styles.empty}>{emptyText}</div>
          ) : (
            shown.map((option) => (
              <div
                key={option.value}
                role="option"
                tabIndex={-1}
                aria-selected={option.value === value}
                className={cx(styles.option, option.value === value && styles.selected)}
                onMouseDown={(event) => {
                  event.preventDefault();
                  pick(option.value);
                }}
              >
                <span className={styles.label}>{option.label}</span>
                {(option.sub || option.right) && (
                  <span className={styles.aside}>
                    {option.sub && <span className={styles.sub}>{option.sub}</span>}
                    {option.right && <span className={styles.right}>{option.right}</span>}
                  </span>
                )}
              </div>
            ))
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
