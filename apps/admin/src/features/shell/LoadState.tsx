'use client';

import { Button, EmptyState, SkeletonCard } from '@cz/ui';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

// First load shows a skeleton, a failure offers a retry; later refetches keep the current rows on screen.
export function LoadState<T>({ query, loading, children }: Readonly<{ query: UseQueryResult<T>; loading?: ReactNode; children: (data: T) => ReactNode }>) {
  if (query.data !== undefined) return children(query.data);
  if (query.isError)
    return (
      <EmptyState
        icon="AlertTriangle"
        title="Couldn't load this"
        body={query.error.message}
        action={
          <Button variant="outline" size="sm" icon="RotateCcw" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      />
    );
  return loading ?? <SkeletonCard lines={6} />;
}
