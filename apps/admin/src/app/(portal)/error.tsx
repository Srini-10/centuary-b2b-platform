'use client';

import { Button, EmptyState } from '@cz/ui';
import { useEffect } from 'react';

export interface PortalErrorProps {
  error: Error & { digest?: string };
  retry: () => void;
}

// One screen's render error stays inside the content area: the shell, sidebar and company switcher keep working.
export default function PortalError({ error, retry }: Readonly<PortalErrorProps>) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <EmptyState
      icon="AlertTriangle"
      title="Something went wrong"
      body="This page hit an unexpected error. Try again, or open another page from the menu."
      action={
        <Button variant="outline" size="sm" icon="RotateCcw" onClick={retry}>
          Try again
        </Button>
      }
    />
  );
}
