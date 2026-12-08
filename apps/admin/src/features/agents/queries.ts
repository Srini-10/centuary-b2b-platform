'use client';

import type { Agent, AgentCompaniesInput, AgentCreated, AgentDetail, AgentInput, AgentOptionList, AgentPage, AgentQuery, Credentials } from '@cz/contracts';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { api, searchParams } from '@/lib/api-client';
import { COMPANY_HEADER } from '@/lib/company';
import { useSync } from '@/lib/sync';

type Filters = Partial<Omit<AgentQuery, 'offset' | 'limit'>>;

export const useAgents = (filters: Filters) =>
  useQuery({ queryKey: ['agents', 'list', filters], queryFn: () => api.get<AgentPage>(`/v1/agents${searchParams({ ...filters, limit: 500 })}`), placeholderData: keepPreviousData });

export const useAgentOptions = () => useQuery({ queryKey: ['agents', 'options'], queryFn: () => api.get<AgentOptionList>('/v1/agents/options') });

// The agents who work in a given company, for choosing a customer's agent there.
export const useAgentOptionsIn = (companyId: string | null) =>
  useQuery({
    queryKey: ['agents', 'options', companyId],
    queryFn: () => api.get<AgentOptionList>('/v1/agents/options', { [COMPANY_HEADER]: companyId! }),
    enabled: Boolean(companyId),
  });

export const useAgent = (id: string) => useQuery({ queryKey: ['agents', 'detail', id], queryFn: () => api.get<AgentDetail>(`/v1/agents/${id}`) });

export function useCreateAgent() {
  const sync = useSync();
  return useMutation({ mutationFn: (input: AgentInput) => api.post<AgentCreated>('/v1/agents', input), onSuccess: () => sync('party') });
}

export function useUpdateAgent() {
  const sync = useSync();
  return useMutation({ mutationFn: ({ id, input }: { id: string; input: AgentInput }) => api.put<Agent>(`/v1/agents/${id}`, input), onSuccess: () => sync('party') });
}

export function useResetAgentPassword() {
  return useMutation({ mutationFn: (id: string) => api.post<Credentials>(`/v1/agents/${id}/password-reset`) });
}

export function useSetAgentActive() {
  const sync = useSync();
  return useMutation({ mutationFn: ({ id, active }: { id: string; active: boolean }) => api.put<Agent>(`/v1/agents/${id}/active`, { active }), onSuccess: () => sync('party') });
}

export function useSetAgentCompanies() {
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: AgentCompaniesInput }) => api.put<AgentDetail>(`/v1/agents/${id}/companies`, input),
    // The agent's companies decide where its customers and counts show.
    onSuccess: () => sync('party'),
  });
}
