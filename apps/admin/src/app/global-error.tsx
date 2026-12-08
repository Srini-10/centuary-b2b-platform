'use client';

import '@cz/ui/styles.css';
import { Button, EmptyState } from '@cz/ui';
import { useEffect } from 'react';

export interface GlobalErrorProps {
  error: Error & { digest?: string };
  retry: () => void;
}

// Last resort when the root layout or the portal shell itself fails; it replaces the whole document.
export default function GlobalError({ error, retry }: Readonly<GlobalErrorProps>) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <html lang="en-IN">
      <body>
        <title>Centuary Admin Portal</title>
        <EmptyState
          icon="AlertTriangle"
          title="Something went wrong"
          body="The portal hit an unexpected error. Try again, or reload the page."
          action={
            <Button variant="outline" size="sm" icon="RotateCcw" onClick={retry}>
              Try again
            </Button>
          }
        />
      </body>
    </html>
  );
}
