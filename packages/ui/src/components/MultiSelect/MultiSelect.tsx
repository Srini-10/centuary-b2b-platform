'use client';

import * as Popover from '@radix-ui/react-popover';
import { type CSSProperties, useState } from 'react';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import { Button } from '../Button/Button';
import { Checkbox } from '../Checkbox/Checkbox';
import control from '../control.module.css';
import panel from '../Popover/panel.module.css';
import { SearchBar } from '../SearchBar/SearchBar';
import styles from './MultiSelect.module.css';

export interface MultiSelectOption {
  value: string;
  label: string;
}

export interface MultiSelectProps {
  value: readonly string[];
  onChange: (value: string[]) => void;
  options: readonly MultiSelectOption[];
  placeholder?: string;
  label?: string;
  searchable?: boolean;
  width?: number;
}

function getMultiSelectSummary(
  value: readonly string[],
  options: readonly MultiSelectOption[],
  placeholder: string,
): string {
  if (value.length === 0) {
    return placeholder;
  }
  if (value.length === 1) {
    return options.find((o) => o.value === value[0])?.label ?? value[0] ?? '';
  }
  return `${value.length} selected`;
}

export function MultiSelect({
  value,
  onChange,
  options,
  placeholder = 'All',
  label,
  searchable = true,
  width,
}: Readonly<MultiSelectProps>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const shown = options.filter((option) => !query || option.label.toLowerCase().includes(query.toLowerCase()));
  const toggle = (item: string) => onChange(value.includes(item) ? value.filter((v) => v !== item) : [...value, item]);
  const summary = getMultiSelectSummary(value, options, placeholder);
  return (
    <div className={styles.wrap} style={width ? ({ '--w': `${width}px` } as CSSProperties) : undefined}>
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setQuery('');
        }}
      >
        <Popover.Trigger asChild>
          <button
            type="button"
            className={cx(control.control, panel.trigger, value.length > 0 && panel.filled, open && control.open)}
          >
            <span className={panel.summary}>{summary}</span>
            {value.length > 1 && <span className={styles.count}>{value.length}</span>}
            <span className={panel.chevron}>
              <Icon name="ChevronDown" size={15} />
            </span>
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="start" sideOffset={5} className={cx(panel.panel, styles.panel)}>
            {label && <div className={styles.heading}>{label.toUpperCase()}</div>}
            {searchable && options.length > 6 && (
              <div className={styles.search}>
                <SearchBar value={query} onChange={setQuery} placeholder="Search" compact />
              </div>
            )}
            <div className={styles.list}>
              {shown.length === 0 ? (
                <div className={styles.empty}>No matches</div>
              ) : (
                shown.map((option) => (
                  <div key={option.value} className={styles.item}>
                    <Checkbox
                      on={value.includes(option.value)}
                      label={option.label}
                      onChange={() => toggle(option.value)}
                    />
                  </div>
                ))
              )}
            </div>
            <div className={panel.footer}>
              <Button size="sm" variant="ghost" onClick={() => onChange(shown.map((o) => o.value))}>
                Select all
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onChange([])}>
                Clear all
              </Button>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
