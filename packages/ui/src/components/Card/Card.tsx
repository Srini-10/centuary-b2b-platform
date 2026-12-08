import type { ReactNode } from 'react';
import { cx } from '../../cx';
import styles from './Card.module.css';

export interface CardProps {
  children: ReactNode;
  pad?: number | 'roomy';
  hoverable?: boolean;
  onClick?: () => void;
  className?: string;
}

export function Card({ children, pad, hoverable, onClick, className }: Readonly<CardProps>) {
  const cardClassName = cx(
    styles.card,
    hoverable && styles.hoverable,
    onClick && styles.clickable,
    pad === 'roomy' && styles.roomy,
    className,
  );
  const cardStyle = typeof pad === 'number' ? { padding: pad } : undefined;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cardClassName}
        style={cardStyle}
      >
        {children}
      </button>
    );
  }

  return (
    <div className={cardClassName} style={cardStyle}>
      {children}
    </div>
  );
}
