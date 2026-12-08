import '@cz/ui/styles.css';
import { MODE_COOKIE, THEME_COOKIE, ThemeProvider, themePreference } from '@cz/ui';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Centuary B2B Ordering Platform',
  description: 'Centuary Admin Portal — orders, catalog, payments and reports',
};

export interface RootLayoutProps {
  children: ReactNode;
}

export default async function RootLayout({ children }: Readonly<RootLayoutProps>) {
  const store = await cookies();
  const { theme, mode } = themePreference(store.get(THEME_COOKIE)?.value, store.get(MODE_COOKIE)?.value);
  return (
    <html lang="en-IN" data-theme={theme} data-mode={mode}>
      <body>
        <ThemeProvider theme={theme} mode={mode}>
          <Providers>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
