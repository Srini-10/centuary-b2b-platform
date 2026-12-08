import type { ThemeKey, ThemeMode, themeValues } from '../theme/tokens.gen';

export type ThemeTokens = (typeof themeValues)[ThemeKey][ThemeMode];
