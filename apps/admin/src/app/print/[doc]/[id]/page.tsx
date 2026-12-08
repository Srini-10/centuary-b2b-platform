import { notFound } from 'next/navigation';
import { type PrintDoc, PrintScreen } from '@/features/print/PrintScreen';

const DOCS = new Set<string>(['order', 'proforma', 'invoice', 'packing-slip', 'delivery-note', 'pricelist']);

export interface PrintPageProps {
  params: Promise<{ doc: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PrintPage({
  params,
  searchParams,
}: Readonly<PrintPageProps>) {
  const { doc, id } = await params;
  if (!DOCS.has(doc)) notFound();
  const sp = await searchParams;
  return <PrintScreen doc={doc as PrintDoc} id={id} searchParams={sp} />;
}
