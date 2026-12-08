import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './Stepper.module.css';

export interface StepperProps {
  qty: number;
  onChange: (qty: number) => void;
  step?: number;
  min?: number;
  compact?: boolean;
}

// Compact is the product-card control: "ADD" until there is a quantity, then a solid brand stepper in the same footprint.
export function Stepper({ qty, onChange, step = 50, min = 0, compact }: Readonly<StepperProps>) {
  if (compact && qty <= 0)
    return (
      <button type="button" className={styles.add} onClick={() => onChange(step)}>
        ADD
      </button>
    );
  return (
    <div className={cx(styles.stepper, compact && styles.compact)}>
      <button type="button" className={styles.step} aria-label="Decrease" onClick={() => onChange(Math.max(min, qty - step))}>
        <Icon name="Minus" size={14} strokeWidth={2.6} />
      </button>
      <span className={styles.qty} aria-live="polite">
        {qty}
      </span>
      <button type="button" className={styles.step} aria-label="Increase" onClick={() => onChange(qty + step)}>
        <Icon name="Plus" size={14} strokeWidth={2.6} />
      </button>
    </div>
  );
}
