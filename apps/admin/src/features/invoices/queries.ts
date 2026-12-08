'use client';

import type {
  InvoiceDetail,
  InvoiceEditInput,
  InvoiceHeadInput,
  InvoicePage,
  InvoiceQuery,
  PaymentInput,
  PaymentsOverview,
  PaymentsQuery,
  ProformaDetail,
  ProformaPage,
  ProformaQuery,
} from '@cz/contracts';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, searchParams } from '@/lib/api-client';
import { useSync } from '@/lib/sync';

export type InvoiceFilters = Partial<Omit<InvoiceQuery, 'offset' | 'limit'>>;
export type ProformaFilters = Partial<Omit<ProformaQuery, 'offset' | 'limit'>>;
export type PaymentFilters = Partial<PaymentsQuery>;

export const useInvoices = (filters: InvoiceFilters, enabled = true) =>
  useQuery({
    queryKey: ['invoices', 'list', filters],
    queryFn: () => api.get<InvoicePage>(`/v1/invoices${searchParams({ ...filters, limit: 500 })}`),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useInvoice = (id: string | null) =>
  useQuery({ queryKey: ['invoices', 'detail', id], queryFn: () => api.get<InvoiceDetail>(`/v1/invoices/${id}`), enabled: Boolean(id) });

export const useProformas = (filters: ProformaFilters, enabled = true) =>
  useQuery({
    queryKey: ['invoices', 'proformas', filters],
    queryFn: () => api.get<ProformaPage>(`/v1/invoices/proformas${searchParams({ ...filters, limit: 500 })}`),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useProformaDetail = (orderId: string | null, slipId?: string | null, proformaId?: string | null) =>
  useQuery({
    queryKey: ['invoices', 'proforma', orderId, slipId ?? null, proformaId ?? null],
    queryFn: () =>
      api.get<ProformaDetail>(
        `/v1/invoices/proformas/${orderId}${searchParams({ slipId: slipId ?? undefined, proformaId: proformaId ?? undefined })}`,
      ),
    enabled: Boolean(orderId),
  });

export const usePayments = (filters: PaymentFilters) =>
  useQuery({
    queryKey: ['payments', filters],
    queryFn: () => api.get<PaymentsOverview>(`/v1/payments${searchParams(filters)}`),
    placeholderData: keepPreviousData,
  });

type Command =
  | { action: 'head'; body: InvoiceHeadInput }
  | { action: 'edit'; body: InvoiceEditInput }
  | { action: 'payments'; body: PaymentInput }
  | { action: 'verify' | 'close'; body: { version: number } };

function executeInvoiceCommand(id: string, command: Command): Promise<InvoiceDetail> {
  const { action, body } = command;
  if (action === 'head') {
    return api.put<InvoiceDetail>(`/v1/invoices/${id}/head`, body);
  }
  if (action === 'edit') {
    return api.put<InvoiceDetail>(`/v1/invoices/${id}`, body);
  }
  return api.post<InvoiceDetail>(`/v1/invoices/${id}/${action}`, body);
}

export function useInvoiceCommand(id: string) {
  const client = useQueryClient();
  const sync = useSync();
  return useMutation({
    mutationFn: (command: Command) => executeInvoiceCommand(id, command),
    onSuccess: (invoice) => {
      client.setQueryData(['invoices', 'detail', id], invoice);
      return sync('invoice');
    },
  });
}
