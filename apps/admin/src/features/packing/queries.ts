'use client';

import type { PackingSummary, Slip, SlipCreate, SlipDraft, SlipPage, SlipQuery, SlipUpdate } from '@cz/contracts';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, searchParams } from '@/lib/api-client';
import { useSync } from '@/lib/sync';

export type SlipFilters = Partial<Omit<SlipQuery, 'offset' | 'limit'>>;

export const useSlips = (filters: SlipFilters) =>
  useQuery({
    queryKey: ['packing', 'list', filters],
    queryFn: () => api.get<SlipPage>(`/v1/packing-slips${searchParams({ ...filters, limit: 500 })}`),
    placeholderData: keepPreviousData,
  });

export const usePackingSummary = () => useQuery({ queryKey: ['packing', 'summary'], queryFn: () => api.get<PackingSummary>('/v1/packing-slips/summary') });

export const useSlip = (id: string | null) =>
  useQuery({ queryKey: ['packing', 'slip', id], queryFn: () => api.get<Slip>(`/v1/packing-slips/${id}`), enabled: Boolean(id) });

// A fresh blank each time the editor opens, so the serial it shows is the one the slip will most likely take. It is read
// once per opening: the form is filled from it, so a refetch while typing (focus, polling, a slip saved elsewhere moving
// the serial) would wipe the slip being written.
export const useSlipDraft = (orderId: string | null) =>
  useQuery({
    queryKey: ['packing', 'draft', orderId],
    queryFn: () => api.get<SlipDraft>(`/v1/packing-slips/new?orderId=${orderId}`),
    enabled: Boolean(orderId),
    staleTime: Infinity,
    gcTime: 0,
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

export function useSaveSlip() {
  const client = useQueryClient();
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, create, update }: { id: string | null; create?: SlipCreate; update?: SlipUpdate }) =>
      id ? api.put<Slip>(`/v1/packing-slips/${id}`, update) : api.post<Slip>('/v1/packing-slips', create),
    onSuccess: async (savedSlip) => {
      client.setQueryData(['packing', 'slip', savedSlip.id], savedSlip);
      await sync('slip');
    },
  });
}

export function useCompleteSlip() {
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, version }: { id: string; version: number }) => api.post<Slip>(`/v1/packing-slips/${id}/complete`, { version }),
    onSuccess: () => sync('slip'),
  });
}

export function useDeleteSlip() {
  const sync = useSync();
  return useMutation({ mutationFn: (id: string) => api.delete(`/v1/packing-slips/${id}`), onSuccess: () => sync('slip') });
}
