'use client';

import type { Offer, OfferInput, ReminderSettings, ReminderSettingsInput } from '@cz/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { useSync } from '@/lib/sync';

export const useOffers = () => useQuery({ queryKey: ['offers'], queryFn: () => api.get<{ items: Offer[] }>('/v1/offers') });
export const useReminderSettings = () => useQuery({ queryKey: ['settings', 'reminders'], queryFn: () => api.get<ReminderSettings>('/v1/settings/reminders') });

export function useSaveOffer() {
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: OfferInput }) => (id ? api.put<Offer>(`/v1/offers/${id}`, input) : api.post<Offer>('/v1/offers', input)),
    onSuccess: () => sync('offer'),
  });
}

export function useOfferActive() {
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => api.put<Offer>(`/v1/offers/${id}/active`, { active }),
    onSuccess: () => sync('offer'),
  });
}

export function useDeleteOffer() {
  const sync = useSync();
  return useMutation({ mutationFn: (id: string) => api.delete(`/v1/offers/${id}`), onSuccess: () => sync('offer') });
}

// The credit period moves every reminder, so invoice and payment views refresh with it.
export function useSaveReminders() {
  const client = useQueryClient();
  const sync = useSync();
  return useMutation({
    mutationFn: (input: ReminderSettingsInput) => api.put<ReminderSettings>('/v1/settings/reminders', input),
    onSuccess: (settings) => {
      client.setQueryData(['settings', 'reminders'], settings);
      return sync('reminders');
    },
  });
}
