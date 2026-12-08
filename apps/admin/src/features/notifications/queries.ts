import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { useSync } from '@/lib/sync';
import type { NotificationList } from '@cz/contracts';

export const useNotifications = () => {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<NotificationList>('/v1/notifications'),
  });
};

export const useMarkNotificationsRead = () => {
  const sync = useSync();
  return useMutation({
    mutationFn: () => api.post('/v1/notifications/mark-read'),
    onSuccess: () => sync('notifications'),
  });
};
