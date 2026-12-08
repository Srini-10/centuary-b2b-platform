'use client';

import type { ConfirmBrakeInput, ManualInvoiceInput, PdfUpload, TallyCommand, TallyKey, TallyRun, TallySettingsInput, TallySync, TallyView } from '@cz/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { api, uploadFile } from '@/lib/api-client';
import { useSync } from '@/lib/sync';

const WATCH_MS = 1500;
const IDLE_MS = 30_000;
// A sync nobody picks up in this long is left to the sync log; the button frees up so it can be asked again.
const GIVE_UP_MS = 10 * 60_000;

// Watched closely while a sync waits or runs and the connector is there to run it; otherwise refreshed now and then
// for the connector's status (a Tally PC that is off, or a run left open by a crashed connector, can last all weekend).
export const useTally = (enabled = true) =>
  useQuery({
    queryKey: ['tally'],
    queryFn: () => api.get<TallyView>('/v1/tally'),
    enabled,
    refetchInterval: (query) => {
      const view = query.state.data;
      return view?.online && (view.running || view.queued) ? WATCH_MS : IDLE_MS;
    },
  });

function getTallyCommandRefetchInterval(query: { state: { data?: TallyCommand; status: string } }, offline: boolean): number | false {
  if (query.state.data?.state === 'done') {
    return false;
  }
  if (offline || query.state.status === 'error') {
    return IDLE_MS;
  }
  return WATCH_MS;
}

// A requested sync is followed until the run it started has finished; slowly while the connector is offline or the API fails.
export const useTallyCommand = (id: string | null, offline: boolean) =>
  useQuery({
    queryKey: ['tally', 'command', id],
    queryFn: () => api.get<TallyCommand>(`/v1/tally/commands/${id}`),
    enabled: Boolean(id),
    refetchInterval: (query) => getTallyCommandRefetchInterval(query, offline),
  });

// A sync or a fixed voucher moves orders, invoices, payments and stock, so every view of them refreshes.
export const useRefreshSynced = () => {
  const sync = useSync();
  return useCallback(() => sync('tally'), [sync]);
};

export function useSaveTallySettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: TallySettingsInput) => api.put<TallyView>('/v1/tally/settings', input),
    onSuccess: (view) => client.setQueryData(['tally'], view),
  });
}

export function useIssueConnectorKey() {
  const sync = useSync();
  return useMutation({ mutationFn: () => api.post<TallyKey>('/v1/tally/key'), onSuccess: () => sync('tallySettings') });
}

export function useSetConnectorKey() {
  const sync = useSync();
  return useMutation({
    mutationFn: (key: string) => api.put<TallyKey>('/v1/tally/key', { key }),
    onSuccess: () => sync('tallySettings'),
  });
}

export interface V2ConnectorTokenResult {
  connectorId: string;
  companyId: string;
  token: string;
  expiresAt: string;
}

export function useIssueV2ConnectorToken() {
  const sync = useSync();
  return useMutation({
    mutationFn: async ({ companyId, connectorId = 'tally-v2-main', name = 'Windows Tally PC' }: { companyId: string; connectorId?: string; name?: string }) => {
      await api.post('/v1/tally/connectors', { companyId, connectorId, name });
      const issued = await api.post<{ token: string; expiresAt: string }>(`/v1/tally/connectors/${encodeURIComponent(connectorId)}/token`, { companyId });
      return { connectorId, companyId, token: issued.token, expiresAt: issued.expiresAt } as V2ConnectorTokenResult;
    },
    onSuccess: () => sync('tallySettings'),
  });
}

export function useSyncTally() {
  const sync = useSync();
  return useMutation({ mutationFn: () => api.post<TallySync>('/v1/tally/sync'), onSuccess: () => sync('tallySettings') });
}

// "Sync now" from any screen: the connector picks it up, and the finished run is handed back once, with every synced view refreshed.
// offline says the connector isn't checking in, so the sync waits until the Tally PC is back.
export function useSyncNow(onDone: (run: TallyRun) => void) {
  const sync = useSyncTally();
  const refresh = useRefreshSynced();
  const [pending, setPending] = useState<{ id: string; at: number } | null>(null);
  const tally = useTally(pending !== null);
  const offline = tally.data ? !tally.data.online : false;
  const command = useTallyCommand(pending?.id ?? null, offline);
  const finished = command.data?.state === 'done' ? command.data.run : null;
  const report = useEffectEvent((run: TallyRun) => {
    void refresh();
    onDone(run);
  });
  useEffect(() => {
    if (finished) report(finished);
  }, [finished]);
  useEffect(() => {
    if (!pending || finished) return;
    const timer = setTimeout(() => setPending(null), Math.max(0, GIVE_UP_MS - (Date.now() - pending.at)));
    return () => clearTimeout(timer);
  }, [pending, finished]);
  const busy = sync.isPending || (pending !== null && !finished);
  return {
    start: () => sync.mutateAsync().then((started) => setPending({ id: started.commandId, at: Date.now() })),
    busy,
    offline: busy && offline,
  };
}

export function useRetryTallyError() {
  const refresh = useRefreshSynced();
  return useMutation({ mutationFn: (id: string) => api.post<TallyView>(`/v1/tally/errors/${id}/retry`), onSuccess: refresh });
}

export function useResolveTallyError() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, resolution }: { id: string; resolution: string }) => api.post<TallyView>(`/v1/tally/errors/${id}/resolve`, { resolution }),
    onSuccess: (view) => client.setQueryData(['tally'], view),
  });
}

export function useConfirmBrakeCancellations() {
  const refresh = useRefreshSynced();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ConfirmBrakeInput }) =>
      api.post<TallyView>(`/v1/tally/errors/${id}/confirm-cancellations`, input),
    onSuccess: refresh,
  });
}

export function useManualInvoice() {
  const refresh = useRefreshSynced();
  return useMutation({ mutationFn: (input: ManualInvoiceInput) => api.post<TallyView>('/v1/tally/invoices', input), onSuccess: refresh });
}

// The PDF goes straight to private storage; only the path it landed at is saved with the invoice.
export function useUploadInvoicePdf() {
  return useMutation({
    mutationFn: async (file: File) => {
      const upload = await api.post<PdfUpload>('/v1/tally/invoice-pdfs');
      await uploadFile(upload.uploadUrl, file);
      return upload.path;
    },
  });
}
