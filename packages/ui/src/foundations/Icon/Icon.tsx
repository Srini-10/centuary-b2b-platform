import { icons, type IconName } from '../icons.gen';
import styles from './Icon.module.css';

export type { IconName };

export type IconTone = 'faint' | 'soft' | 'mid' | 'primary' | 'info' | 'pending';

export interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  color?: string;
  tone?: IconTone;
}

const TONES: Record<IconTone, string> = {
  faint: 'var(--cz-color-text-faint)',
  soft: 'var(--cz-color-text-soft)',
  mid: 'var(--cz-color-text-mid)',
  primary: 'var(--cz-color-primary)',
  info: 'var(--cz-color-info)',
  pending: 'var(--cz-color-pending)',
};

export function Icon({ name, size = 18, strokeWidth = 2, color = 'currentColor', tone }: Readonly<IconProps>) {
  // Names can come from data (a notification's icon column); an unknown one draws a neutral glyph instead of crashing the page.
  const Glyph = icons[name] ?? icons.Info;
  return <Glyph className={styles.icon} size={size} strokeWidth={strokeWidth} color={tone ? TONES[tone] : color} aria-hidden />;
}
