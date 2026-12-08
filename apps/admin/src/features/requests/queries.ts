'use client';

import type { PricelistPage, PricelistQuery, PricelistRequest, SamplePage, SampleQuery, SampleRequest } from '@cz/contracts';
import type { PricelistStatus, SampleStatus } from '@cz/domain';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { api, searchParams } from '@/lib/api-client';
import { useSync } from '@/lib/sync';

export type SampleFilters = Partial<Omit<SampleQuery, 'offset' | 'limit'>>;
export type PricelistFilters = Partial<Omit<PricelistQuery, 'offset' | 'limit'>>;

export const useSamples = (filters: SampleFilters) =>
  useQuery({
    queryKey: ['samples', filters],
    queryFn: () => api.get<SamplePage>(`/v1/samples${searchParams({ ...filters, limit: 500 })}`),
    placeholderData: keepPreviousData,
  });

export const usePricelists = (filters: PricelistFilters) =>
  useQuery({
    queryKey: ['pricelists', filters],
    queryFn: () => api.get<PricelistPage>(`/v1/pricelists${searchParams({ ...filters, limit: 500 })}`),
    placeholderData: keepPreviousData,
  });

// A request's status moves its list and the sidebar badge.
export function useSampleStatus() {
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: SampleStatus }) => api.post<SampleRequest>(`/v1/samples/${id}/status`, { status }),
    onSuccess: () => sync('sample'),
  });
}

export function usePricelistStatus() {
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: PricelistStatus }) => api.post<PricelistRequest>(`/v1/pricelists/${id}/status`, { status }),
    onSuccess: () => sync('pricelist'),
  });
}
