'use client';

import { OverlayProvider } from '@cz/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { createQueryClient } from '@/lib/query-client';

export interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: Readonly<ProvidersProps>) {
  const [client] = useState(createQueryClient);
  return (
    <QueryClientProvider client={client}>
      <OverlayProvider>{children}</OverlayProvider>
    </QueryClientProvider>
  );
}
