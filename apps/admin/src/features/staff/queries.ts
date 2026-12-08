'use client';

import type { Credentials, Salesperson, SalespersonUpdate, StaffCreated, StaffInput, StaffList, StaffUser } from '@cz/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { useSync } from '@/lib/sync';

export const useStaff = () => useQuery({ queryKey: ['staff'], queryFn: () => api.get<StaffList>('/v1/staff') });

export function useCreateStaff() {
  const sync = useSync();
  return useMutation({ mutationFn: (input: StaffInput) => api.post<StaffCreated>('/v1/staff', input), onSuccess: () => sync('staff') });
}

export function useUpdateStaff() {
  const sync = useSync();
  return useMutation({ mutationFn: ({ id, input }: { id: string; input: StaffInput }) => api.put<StaffUser>(`/v1/staff/${id}`, input), onSuccess: () => sync('staff') });
}

export function useResetStaffPassword() {
  return useMutation({ mutationFn: (id: string) => api.post<Credentials>(`/v1/staff/${id}/password-reset`) });
}

export function useSetStaffActive() {
  const sync = useSync();
  return useMutation({ mutationFn: ({ id, active }: { id: string; active: boolean }) => api.put<StaffUser>(`/v1/staff/${id}/active`, { active }), onSuccess: () => sync('staff') });
}

export function useSaveSalesperson() {
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: SalespersonUpdate }) =>
      id ? api.put<Salesperson>(`/v1/staff/salespersons/${id}`, input) : api.post<Salesperson>('/v1/staff/salespersons', { name: input.name }),
    onSuccess: () => sync('staff'),
  });
}
