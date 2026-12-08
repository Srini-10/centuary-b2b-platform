'use client';

import type { Credentials, Customer, CustomerCompaniesInput, CustomerDetail, CustomerOptionList, CustomerPage, CustomerQuery, TallyPartyList } from '@cz/contracts';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { api, download, searchParams } from '@/lib/api-client';
import { useSync } from '@/lib/sync';

export type CustomerFilters = Partial<Omit<CustomerQuery, 'offset' | 'limit'>>;

export const useCustomers = (filters: CustomerFilters) =>
  useQuery({
    queryKey: ['customers', 'list', filters],
    queryFn: () => api.get<CustomerPage>(`/v1/customers${searchParams({ ...filters, limit: 500 })}`),
    placeholderData: keepPreviousData,
  });

export const useCustomerOptions = () => useQuery({ queryKey: ['customers', 'options'], queryFn: () => api.get<CustomerOptionList>('/v1/customers/options') });

export const useCustomer = (id: string | null) =>
  useQuery({ queryKey: ['customers', 'detail', id], queryFn: () => api.get<CustomerDetail>(`/v1/customers/${id}`), enabled: Boolean(id) });

export const exportCustomers = (filters: CustomerFilters) => download(`/v1/customers/export${searchParams(filters)}`);

export function useResetCustomerPassword() {
  return useMutation({ mutationFn: (id: string) => api.post<Credentials>(`/v1/customers/${id}/password-reset`) });
}

export function useSetCustomerActive() {
  const sync = useSync();
  return useMutation({ mutationFn: ({ id, active }: { id: string; active: boolean }) => api.put<Customer>(`/v1/customers/${id}/active`, { active }), onSuccess: () => sync('party') });
}

export function useTransferCustomer() {
  const sync = useSync();
  return useMutation({ mutationFn: ({ id, agentId }: { id: string; agentId: string }) => api.put<Customer>(`/v1/customers/${id}/agent`, { agentId }), onSuccess: () => sync('party') });
}

export function useSetCustomerCompanies() {
  const sync = useSync();
  return useMutation({ mutationFn: ({ id, input }: { id: string; input: CustomerCompaniesInput }) => api.put<CustomerDetail>(`/v1/customers/${id}/companies`, input), onSuccess: () => sync('party') });
}

export const useTallyParties = (companyId: string | null) =>
  useQuery({
    queryKey: ['customers', 'tally-parties', companyId],
    queryFn: () => api.get<TallyPartyList>(`/v1/tally/parties${searchParams({ companyId })}`),
    enabled: Boolean(companyId),
  });

export function useImportTallyParties() {
  const sync = useSync();
  // The parties left to import live under ['customers', 'tally-parties'], so the callout clears with the list.
  return useMutation({ mutationFn: () => api.post<{ imported: number }>('/v1/tally/parties/import'), onSuccess: () => sync('party') });
}
