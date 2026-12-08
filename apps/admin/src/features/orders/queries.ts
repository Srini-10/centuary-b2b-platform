'use client';

import type {
  AdvanceInput,
  DirectOrderInput,
  NavBadges,
  OrderDetail,
  OrderLinesInput,
  OrderPage,
  OrderPlaced,
  OrderQuery,
  PartialApprovalInput,
  PendingSummary,
  PlaceOptions,
} from '@cz/contracts';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, searchParams } from '@/lib/api-client';
import { useSync } from '@/lib/sync';

export type OrderFilters = Partial<Omit<OrderQuery, 'offset' | 'limit'>>;

export const useOrders = (filters: OrderFilters) =>
  useQuery({
    queryKey: ['orders', 'list', filters],
    queryFn: () => api.get<OrderPage>(`/v1/orders${searchParams({ ...filters, limit: 500 })}`),
    placeholderData: keepPreviousData,
  });

export const usePendingSummary = () =>
  useQuery({
    queryKey: ['orders', 'pending-summary'],
    queryFn: () => api.get<PendingSummary>('/v1/orders/pending-summary'),
  });

export const useOrder = (id: string) =>
  useQuery({ queryKey: ['orders', 'detail', id], queryFn: () => api.get<OrderDetail>(`/v1/orders/${id}`) });

export const usePlaceOptions = () =>
  useQuery({ queryKey: ['orders', 'new'], queryFn: () => api.get<PlaceOptions>('/v1/orders/new') });

// Sidebar counts refresh with the rest of the screen (LIVE_MS) and after any order or request change.
export const useNavBadges = (enabled: boolean) =>
  useQuery({ queryKey: ['orders', 'badges'], queryFn: () => api.get<NavBadges>('/v1/dashboard/badges'), enabled });

export function usePlaceOrder() {
  const sync = useSync();
  return useMutation({
    // One key per dialog submission, so a retried request can't raise the order twice.
    mutationFn: ({ input, key }: { input: DirectOrderInput; key: string }) =>
      api.post<OrderPlaced>('/v1/orders', input, { 'idempotency-key': key }),
    onSuccess: () => sync('order'),
  });
}

type Command =
  | { action: 'approve' | 'resume' | 're-request' | 'close'; body: { version: number } }
  | { action: 'reject' | 'hold'; body: { version: number; reason: string } }
  | { action: 'partial-approve'; body: PartialApprovalInput }
  | { action: 'tags'; body: { version: number; tags: string[] } }
  | { action: 'lines'; body: OrderLinesInput }
  | { action: 'proforma' | 'invoice-copies'; body: { version: number; slipId: string } }
  | { action: 'advance'; body: AdvanceInput }
  | { action: 'dispatch'; body: { version: number; lr: string } };

export function useOrderCommand(id: string) {
  const client = useQueryClient();
  const sync = useSync();
  return useMutation({
    mutationFn: ({ action, body }: Command) =>
      action === 'tags' || action === 'lines'
        ? api.put<OrderDetail>(`/v1/orders/${id}/${action}`, body)
        : api.post<OrderDetail>(`/v1/orders/${id}/${action}`, body),
    onSuccess: (order) => {
      client.setQueryData(['orders', 'detail', id], order);
      return sync('order');
    },
  });
}
