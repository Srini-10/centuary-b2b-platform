import { cx } from '../../cx';
import styles from './FilterChips.module.css';

export type FilterChipsVariant = 'width' | 'status' | 'category' | 'option';

export interface FilterChipsProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  variant?: FilterChipsVariant;
  scroll?: boolean;
  label?: string;
}

// One row of single-select pills; the variants are the prototype's width filter, status filter, category and option pickers.
export function FilterChips<T extends string>({ options, value, onChange, variant = 'width', scroll, label }: Readonly<FilterChipsProps<T>>) {
  return (
    <div className={cx(styles.row, scroll && styles.scroll)} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          className={cx(styles.chip, styles[variant], option.value === value && styles.on)}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
