'use client';

import { SegmentedControl } from '../../components/SegmentedControl/SegmentedControl';
import type { ColorMode } from '../../theme/preferences';
import { useTheme } from '../../theme/ThemeProvider';
import styles from './ThemeSwitcher.module.css';

const MODES = [
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
  { key: 'system', label: 'System' },
] as const satisfies readonly { key: ColorMode; label: string }[];

export function ThemeSwitcher() {
  const { mode, setMode } = useTheme();
  return (
    <div className={styles.switcher}>
      <div className={styles.label}>APPEARANCE</div>
      <SegmentedControl label="Colour mode" options={MODES} value={mode} onChange={setMode} fullWidth />
    </div>
  );
}
