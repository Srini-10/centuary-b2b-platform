'use client';

import type { Report, ReportTab } from '@cz/contracts';
import { useQuery } from '@tanstack/react-query';
import { api, download, searchParams } from '@/lib/api-client';

export type ReportFilters = {
  from?: string;
  to?: string;
  q?: string;
  agentIds?: string;
  customerId?: string;
  sort?: string;
  dir?: 'asc' | 'desc';
  offset?: number;
  limit?: number;
};

export const useReport = (tab: ReportTab, filters: ReportFilters) =>
  useQuery({
    queryKey: ['reports', tab, filters],
    queryFn: () => api.get<Report>(`/v1/reports/${tab}${searchParams(filters)}`),
    // Moving between filters on one book keeps the rows on screen; a different book starts from its skeleton.
    placeholderData: (previous) => (previous?.tab === tab ? previous : undefined),
  });

export const exportReport = (tab: ReportTab, filters: ReportFilters) => download(`/v1/reports/${tab}/export${searchParams(filters)}`);
