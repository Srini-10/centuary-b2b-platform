'use client';

import type { CSSProperties } from 'react';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import styles from './SearchBar.module.css';

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  prominent?: boolean;
  compact?: boolean;
  width?: number;
}

// Prominent only changes the Modern theme: taller, rounder and lifted by the search shadow.
export function SearchBar({ value, onChange, placeholder = 'Search', prominent, compact, width }: Readonly<SearchBarProps>) {
  return (
    <div
      className={cx(styles.bar, prominent && styles.prominent, compact && styles.compact, width !== undefined && styles.sized)}
      style={width ? ({ '--w': `${width}px` } as CSSProperties) : undefined}
    >
      <Icon name="Search" size={15} color="var(--cz-color-text-faint)" />
      <input
        className={styles.input}
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && <IconButton name="X" size={13} title="Clear search" onClick={() => onChange('')} />}
    </div>
  );
}
