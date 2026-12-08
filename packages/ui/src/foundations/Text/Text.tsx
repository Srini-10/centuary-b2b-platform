import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../../cx';
import styles from './Text.module.css';

export type TextSize = 10 | 10.5 | 11 | 11.5 | 12 | 12.5 | 13 | 13.5 | 14;
export type TextTone = 'text' | 'mid' | 'soft' | 'faint' | 'primary' | 'pending';

export interface TextProps {
  size?: TextSize;
  tone?: TextTone;
  weight?: 'regular' | 'medium' | 'semi' | 'bold';
  leading?: 'normal' | 'snug' | 'relaxed' | 'loose';
  block?: boolean;
  mono?: boolean;
  // Wraps inside a table cell, which otherwise keeps to one line.
  wrap?: boolean;
  children: ReactNode;
}

// The prototype's small copy: notes, sub-lines and mono codes, on the type scale and colour tokens.
export function Text({ size = 13, tone = 'text', weight = 'regular', leading = 'normal', block, mono, wrap, children }: Readonly<TextProps>) {
  const Tag = block ? 'div' : 'span';
  return (
    <Tag className={cx(styles.text, styles[tone], styles[weight], styles[leading], mono && styles.mono, wrap && styles.wrap)} style={{ '--size': `${size}px` } as CSSProperties}>
      {children}
    </Tag>
  );
}
