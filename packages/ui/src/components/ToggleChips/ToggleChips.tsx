import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './ToggleChips.module.css';

export interface ToggleChipsProps {
  options: readonly string[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  label?: string;
}

// Pills that each switch on and off, ticked when on (the order tag picker).
export function ToggleChips({ options, value, onChange, label }: Readonly<ToggleChipsProps>) {
  const toggle = (option: string) => onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);
  return (
    <fieldset className={styles.row}>
      {label && <legend className={styles.srOnly}>{label}</legend>}
      {options.map((option) => {
        const on = value.includes(option);
        return (
          <button key={option} type="button" aria-pressed={on} className={cx(styles.chip, on && styles.on)} onClick={() => toggle(option)}>
            {on && <Icon name="Check" size={12} strokeWidth={3} />}
            {option}
          </button>
        );
      })}
    </fieldset>
  );
}
