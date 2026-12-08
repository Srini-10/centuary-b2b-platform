import Link from 'next/link';
import { Button, EmptyState } from '@cz/ui';

export default function PortalNotFound() {
  return (
    <EmptyState
      icon="Search"
      title="Page not found"
      body="This page doesn't exist or has moved."
      action={
        <Link href="/dashboard">
          <Button variant="primary" size="sm">
            Return to Dashboard
          </Button>
        </Link>
      }
    />
  );
}
