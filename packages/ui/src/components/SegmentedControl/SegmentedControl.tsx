import { cx } from '../../cx';
import styles from './SegmentedControl.module.css';

export interface SegmentedOption<T extends string> {
  key: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
  fullWidth?: boolean;
}

export function SegmentedControl<T extends string>({ options, value, onChange, label, fullWidth }: Readonly<SegmentedControlProps<T>>) {
  return (
    <div className={cx(styles.track, fullWidth && styles.full)} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          role="radio"
          aria-checked={option.key === value}
          className={cx(styles.item, option.key === value && styles.on)}
          onClick={() => onChange(option.key)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
