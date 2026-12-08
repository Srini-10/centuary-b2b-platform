import type { CSSProperties } from 'react';
import { cx } from '../../cx';
import styles from './Avatar.module.css';

const TONES = ['tone0', 'tone1', 'tone2', 'tone3', 'tone4', 'tone5'] as const;

function toneOf(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + (name.codePointAt(i) ?? 0)) % 6;
  }
  return TONES[h]!;
}

export interface AvatarProps {
  readonly name: string;
  readonly size?: number;
}

export function Avatar({ name, size }: Readonly<AvatarProps>) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase();
  const sizing = size ? ({ '--cz-avatar-size': `${size}px` } as CSSProperties) : undefined;
  return (
    <span className={cx(styles.avatar, styles[toneOf(name)])} style={sizing} aria-hidden>
      {initials}
    </span>
  );
}
