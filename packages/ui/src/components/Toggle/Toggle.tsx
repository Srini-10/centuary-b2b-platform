import { cx } from '../../cx';
import styles from './Toggle.module.css';

export interface ToggleProps {
  on: boolean;
  onChange: (on: boolean) => void;
  label: string;
  caption?: string;
  disabled?: boolean;
}

export function Toggle({ on, onChange, label, caption, disabled }: Readonly<ToggleProps>) {
  const toggle = (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      className={cx(styles.track, on && styles.on)}
      onClick={() => onChange(!on)}
    >
      <span className={styles.knob} />
    </button>
  );
  if (!caption) return toggle;
  return (
    <div className={styles.captioned}>
      {toggle}
      <span className={styles.caption}>{caption}</span>
    </div>
  );
}
