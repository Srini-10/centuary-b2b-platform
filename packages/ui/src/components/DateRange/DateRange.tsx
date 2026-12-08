'use client';

import { fmtShortDate, istDate } from '@cz/domain';
import * as Popover from '@radix-ui/react-popover';
import { useState } from 'react';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import { Button } from '../Button/Button';
import control from '../control.module.css';
import { Field } from '../Field/Field';
import panel from '../Popover/panel.module.css';
import { TextInput } from '../TextInput/TextInput';
import styles from './DateRange.module.css';

const PRESETS = [
  ['7d', 7],
  ['30d', 30],
  ['90d', 90],
  ['1y', 365],
] as const;

export interface DateRangeProps {
  readonly from: string;
  readonly to: string;
  readonly onChange: (from: string, to: string) => void;
  readonly placeholder?: string;
  readonly compact?: boolean;
}

function getDateRangeSummary(from: string, to: string, placeholder: string): string {
  if (from && to) return `${fmtShortDate(from)} – ${fmtShortDate(to)}`;
  if (from) return `From ${fmtShortDate(from)}`;
  if (to) return `Until ${fmtShortDate(to)}`;
  return placeholder;
}

// Dates are IST calendar days (YYYY-MM-DD).
export function DateRange({ from, to, onChange, placeholder = 'Any date', compact }: Readonly<DateRangeProps>) {
  const [open, setOpen] = useState(false);
  const has = Boolean(from || to);
  const summary = getDateRangeSummary(from, to, placeholder);
  const last = (days: number) => onChange(istDate(Date.now() - days * 86400000), istDate(Date.now()));
  return (
    <div className={cx(styles.wrap, compact && styles.compact)}>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button type="button" className={cx(control.control, panel.trigger, styles.trigger, has && panel.filled, open && control.open)}>
            <Icon name="CalendarDays" size={14} color={has ? 'var(--cz-color-primary)' : 'var(--cz-color-text-faint)'} />
            <span className={panel.summary}>{summary}</span>
            <span className={panel.chevron}>
              <Icon name="ChevronDown" size={15} />
            </span>
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="start" sideOffset={5} className={cx(panel.panel, styles.panel)}>
            <div className={styles.fields}>
              <Field label="From date">
                <TextInput type="date" value={from} onChange={(next) => onChange(next, to)} />
              </Field>
              <Field label="To date">
                <TextInput type="date" value={to} onChange={(next) => onChange(from, next)} />
              </Field>
            </div>
            <div className={styles.presets}>
              {PRESETS.map(([label, days]) => (
                <button key={label} type="button" className={styles.preset} onClick={() => last(days)}>
                  Last {label}
                </button>
              ))}
            </div>
            <div className={panel.footer}>
              <Button size="sm" variant="ghost" onClick={() => onChange('', '')}>
                Clear
              </Button>
              <Button size="sm" onClick={() => setOpen(false)}>
                Done
              </Button>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
