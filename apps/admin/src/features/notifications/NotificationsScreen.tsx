'use client';

import { fmtDT } from '@cz/domain';
import { Card, EmptyState, type IconName, ListRow, SkeletonQueue, Stack, Text } from '@cz/ui';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { LoadState } from '../shell/LoadState';
import { useMarkNotificationsRead, useNotifications } from './queries';

export function NotificationsScreen() {
  const query = useNotifications();
  // The stable mutate function, not the mutation result (a new object every render), or the effect re-fires on each render.
  const { mutate: markRead } = useMarkNotificationsRead();
  const router = useRouter();
  const unread = query.data?.unreadCount ?? 0;

  useEffect(() => {
    if (unread > 0) markRead();
  }, [unread, markRead]);

  return (
    <Stack gap={16}>
      <LoadState query={query} loading={<SkeletonQueue rows={5} />}>
        {(data) =>
          data.items.length === 0 ? (
            <EmptyState icon="BellRing" title="Notifications" body="You have no notifications." />
          ) : (
            <Card>
              {data.items.map((n) => (
                <ListRow
                  key={n.id}
                  icon={n.icon as IconName}
                  title={n.title}
                  sub={n.message}
                  right={
                    <Text size={12} tone={n.read ? 'faint' : 'primary'}>
                      {fmtDT(n.createdAt)}
                    </Text>
                  }
                  onClick={n.link ? () => router.push(n.link!) : undefined}
                  chevron={Boolean(n.link)}
                />
              ))}
            </Card>
          )
        }
      </LoadState>
    </Stack>
  );
}
