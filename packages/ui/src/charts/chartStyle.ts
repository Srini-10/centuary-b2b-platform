import type { CSSProperties } from 'react';

export const axisTick = { fontSize: 10.5, fill: 'var(--cz-color-chart-axis)' };

export const tooltipStyle: CSSProperties = {
  background: 'var(--cz-color-toast-bg)',
  border: 'none',
  borderRadius: 8,
  fontSize: 11.5,
  color: 'var(--cz-color-toast-text)',
  fontFamily: 'var(--cz-font-family)',
  boxShadow: 'var(--cz-shadow-pop)',
};

export const tooltipItem: CSSProperties = { color: 'var(--cz-extra-white)' };

export const tooltipLabel: CSSProperties = { color: 'var(--cz-extra-white)', fontWeight: 700 };
