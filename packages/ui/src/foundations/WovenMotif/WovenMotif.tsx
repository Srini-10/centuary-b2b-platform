'use client';

import { cx } from '../../cx';
import { useTheme } from '../../theme/ThemeProvider';
import styles from './WovenMotif.module.css';

export interface WovenMotifProps {
  className?: string;
}

export function WovenMotif({ className }: Readonly<WovenMotifProps>) {
  const { misc } = useTheme();
  if (misc.motif !== 'woven') return null;
  return <div className={cx(styles.woven, className)} aria-hidden />;
}
