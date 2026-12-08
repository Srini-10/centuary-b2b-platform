import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

export type AuditLog = {
  id: string;
  at: string;
  actorName: string;
  actorRole: string;
  module: string;
  action: string;
  ref: string;
  before: string;
  after: string;
};

export const useAuditLogs = () => {
  return useQuery({
    queryKey: ['audit'],
    queryFn: () => api.get<{ items: AuditLog[] }>('/v1/audit'),
  });
};
