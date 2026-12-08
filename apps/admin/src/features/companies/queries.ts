'use client';

import type { Company, CompanyInput, CompanyList } from '@cz/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { useSync } from '@/lib/sync';

export const useCompanies = () => useQuery({ queryKey: ['companies'], queryFn: () => api.get<CompanyList>('/v1/companies') });

export function useUpdateCompany() {
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CompanyInput }) => api.put<Company>(`/v1/companies/${id}`, input),
    onSuccess: () => sync('company'),
  });
}

// Asks for the company's whole Tally book to be read again from its first day. Nothing is written into Tally.
export function useReReadHistory() {
  const sync = useSync();
  return useMutation({
    mutationFn: (id: string) => api.post<Company>(`/v1/companies/${id}/history`),
    onSuccess: () => sync('company'),
  });
}

export const inputOf = (company: Company, patch: Partial<CompanyInput> = {}): CompanyInput => ({
  enabled: company.enabled,
  isDefault: company.isDefault,
  sort: company.sort,
  letterhead: {
    ...company.letterhead,
    cin: company.letterhead.cin ?? '',
    udyam: company.letterhead.udyam ?? '',
    bank: company.letterhead.bank ?? { name: '', account: '', branchIfsc: '' },
  },
  tallyLedgers: company.tallyLedgers,
  ...patch,
});
