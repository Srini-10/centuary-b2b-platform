import type { CSSProperties } from 'react';
import { cx } from '../../cx';
import logo from './centuary-logo.jpg';
import styles from './Logo.module.css';

export interface LogoProps {
  size?: number;
  wordmark?: boolean;
  light?: boolean;
  className?: string;
}

export function Logo({ size, wordmark = true, light = false, className }: Readonly<LogoProps>) {
  const sizing = size ? ({ '--cz-logo-size': `${size}px` } as CSSProperties) : undefined;
  return (
    <span className={cx(styles.logo, light && styles.light, className)} style={sizing}>
      <span className={styles.tile}>
        <img className={styles.image} src={logo.src} alt="Centuary logo" />
      </span>
      {wordmark && (
        <span className={styles.wordmark}>
          <span className={styles.name}>CENTUARY</span>
          <span className={styles.tagline}>B2B ORDERING</span>
        </span>
      )}
    </span>
  );
}
