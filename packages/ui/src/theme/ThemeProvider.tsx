'use client';

import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { type ColorMode, MODE_COOKIE, THEME_COOKIE } from './preferences';
import { misc, type ThemeKey } from './tokens.gen';

interface ThemeState {
  theme: ThemeKey;
  mode: ColorMode;
  misc: (typeof misc)[ThemeKey];
  setTheme: (theme: ThemeKey) => void;
  setMode: (mode: ColorMode) => void;
}

const ThemeContext = createContext<ThemeState | null>(null);

const remember = (name: string, value: string) => {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
};

export interface ThemeProviderProps {
  theme: ThemeKey;
  mode: ColorMode;
  children: ReactNode;
}

export function ThemeProvider({ theme: initialTheme, mode: initialMode, children }: Readonly<ThemeProviderProps>) {
  const [theme, setTheme] = useState(initialTheme);
  const [mode, setMode] = useState(initialMode);

  const applyTheme = useCallback((next: ThemeKey) => {
    document.documentElement.dataset.theme = next;
    remember(THEME_COOKIE, next);
    setTheme(next);
  }, []);

  const applyMode = useCallback((next: ColorMode) => {
    document.documentElement.dataset.mode = next;
    remember(MODE_COOKIE, next);
    setMode(next);
  }, []);

  const contextValue = useMemo(
    () => ({ theme, mode, misc: misc[theme], setTheme: applyTheme, setMode: applyMode }),
    [theme, mode, applyTheme, applyMode],
  );

  return <ThemeContext value={contextValue}>{children}</ThemeContext>;
}

export function useTheme(): ThemeState {
  const state = useContext(ThemeContext);
  if (!state) throw new Error('useTheme must be used inside <ThemeProvider>');
  return state;
}
