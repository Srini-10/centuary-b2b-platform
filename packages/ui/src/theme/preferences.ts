import { themeKeys, type ThemeKey } from './tokens.gen';

export const COLOR_MODES = ['light', 'dark', 'system'] as const;
export type ColorMode = (typeof COLOR_MODES)[number];

export const THEME_COOKIE = 'cz_theme';
export const MODE_COOKIE = 'cz_mode';

export function themePreference(theme?: string, mode?: string): { theme: ThemeKey; mode: ColorMode } {
  return {
    theme: themeKeys.find((k) => k === theme) ?? 'professional',
    mode: COLOR_MODES.find((m) => m === mode) ?? 'system',
  };
}
