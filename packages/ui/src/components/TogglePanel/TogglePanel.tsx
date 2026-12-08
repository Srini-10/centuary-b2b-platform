import { Toggle } from '../Toggle/Toggle';
import styles from './TogglePanel.module.css';

export interface TogglePanelProps {
  title: string;
  sub: string;
  on: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
}

// A setting on its own shaded strip: what it does on the left, the switch on the right.
export function TogglePanel({ title, sub, on, onChange, disabled }: Readonly<TogglePanelProps>) {
  return (
    <div className={styles.panel}>
      <div>
        <div className={styles.title}>{title}</div>
        <div className={styles.sub}>{sub}</div>
      </div>
      <Toggle on={on} onChange={onChange} label={title} disabled={disabled} />
    </div>
  );
}
