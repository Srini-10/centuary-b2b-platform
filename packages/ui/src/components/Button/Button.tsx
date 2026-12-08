import type { ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'dangerGhost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const ICON_SIZE: Record<ButtonSize, number> = { sm: 14, md: 16, lg: 18 };

export interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconRight?: IconName;
  children?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  full?: boolean;
  title?: string;
  type?: 'button' | 'submit';
  // Waiting on the server: the icon turns into a spinner and the button can't be pressed again.
  busy?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  children,
  onClick,
  disabled,
  full,
  title,
  type = 'button',
  busy,
}: Readonly<ButtonProps>) {
  return (
    <button
      type={type}
      title={title}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      onClick={onClick}
      className={cx(styles.button, styles[variant], styles[size], full && styles.full, !children && styles.iconOnly)}
    >
      {busy ? (
        <span className={styles.spin}>
          <Icon name="RefreshCw" size={ICON_SIZE[size]} />
        </span>
      ) : (
        icon && <Icon name={icon} size={ICON_SIZE[size]} />
      )}
      {children}
      {iconRight && <Icon name={iconRight} size={ICON_SIZE[size]} />}
    </button>
  );
}
