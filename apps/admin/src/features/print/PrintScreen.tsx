'use client';

import { DocumentFrame } from '@cz/ui';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { fetchText } from '@/lib/api-client';
import { LoadState } from '../shell/LoadState';

export type PrintDoc = 'order' | 'proforma' | 'invoice' | 'packing-slip' | 'delivery-note' | 'pricelist';

// Where each printable document comes from; the API renders them all from the screens' own data.
const PATHS: Record<PrintDoc, (id: string, query: URLSearchParams) => string> = {
  order: (id) => `/v1/documents/orders/${id}`,
  proforma: (id, query) => {
    const qs = new URLSearchParams();
    const slip = query?.get?.('slip');
    const pfId = query?.get?.('pfId');
    if (slip) qs.set('slipId', slip);
    if (pfId) qs.set('proformaId', pfId);
    const tail = qs.toString();
    return `/v1/documents/orders/${id}/proforma${tail ? `?${tail}` : ''}`;
  },
  invoice: (id) => `/v1/documents/invoices/${id}`,
  'packing-slip': (id) => `/v1/documents/packing-slips/${id}`,
  'delivery-note': (id) => `/v1/documents/delivery-notes/${id}`,
  pricelist: (_, query) => {
    const categories = query?.get?.('categories');
    const qs = categories ? `?categoryIds=${categories}` : '';
    return `/v1/documents/pricelist${qs}`;
  },
};

export interface PrintScreenProps {
  doc: PrintDoc;
  id: string;
  query?: URLSearchParams | Record<string, unknown>;
  searchParams?: Record<string, string | string[] | undefined>;
}

// Opens in its own tab, like the prototype's print window; the browser's dialog also saves it as a PDF.
export function PrintScreen({
  doc,
  id,
  query,
  searchParams,
}: Readonly<PrintScreenProps>) {
  const params = useMemo(() => {
    const raw = searchParams ?? query;
    if (raw instanceof URLSearchParams) return raw;
    const sp = new URLSearchParams();
    if (raw && typeof raw === 'object') {
      for (const [k, v] of Object.entries(raw)) {
        if (typeof v === 'string') sp.set(k, v);
        else if (Array.isArray(v)) v.forEach((item) => sp.append(k, String(item)));
      }
    }
    return sp;
  }, [searchParams, query]);

  const page = useQuery({
    queryKey: ['print', doc, id, params.toString()],
    queryFn: () => fetchText(PATHS[doc](id, params)),
    staleTime: 0,
    // A document is read once; a re-read would redraw the frame and could raise the print dialog again.
    refetchInterval: false,
    refetchOnWindowFocus: false,
  });
  const title = /<title>([^<]*)<\/title>/.exec(page.data ?? '')?.[1] ?? 'Document';
  // The print dialog offers the page title as the PDF's file name.
  useEffect(() => {
    if (page.data) document.title = title;
  }, [page.data, title]);
  return <LoadState query={page}>{(html) => <DocumentFrame html={html} title={title} autoPrint />}</LoadState>;
}
