import type { CSSProperties } from 'react';
import { cx } from '../../cx';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import { status, type StatusKind } from '../../theme/tokens.gen';
import styles from './StatusChip.module.css';

export type StatusState<K extends StatusKind> = keyof (typeof status)[K] & string;

export interface StatusChipProps<K extends StatusKind> {
  state: StatusState<K>;
  kind?: K;
  size?: 'md' | 'sm';
}

export function StatusChip<K extends StatusKind = 'order'>({ state, kind = 'order' as K, size = 'md' }: Readonly<StatusChipProps<K>>) {
  const meta = (status[kind] as Record<string, { icon: string; fg: string; bg: string }>)[state];
  if (!meta) return null;
  const colors = { '--chip-fg': meta.fg, '--chip-bg': meta.bg } as CSSProperties;
  return (
    <span className={cx(styles.chip, size === 'sm' && styles.sm)} style={colors}>
      <Icon name={meta.icon as IconName} size={size === 'sm' ? 11 : 12} strokeWidth={2.4} />
      {state}
    </span>
  );
}
