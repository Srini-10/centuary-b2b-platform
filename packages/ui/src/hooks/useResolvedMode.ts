'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from '../theme/ThemeProvider';

const DARK = '(prefers-color-scheme: dark)';

const subscribe = (notify: () => void) => {
  const query = matchMedia(DARK);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};

export function useResolvedMode(): 'light' | 'dark' {
  const { mode } = useTheme();
  const systemDark = useSyncExternalStore(subscribe, () => matchMedia(DARK).matches, () => false);
  if (mode === 'system') {
    return systemDark ? 'dark' : 'light';
  }
  return mode;
}
