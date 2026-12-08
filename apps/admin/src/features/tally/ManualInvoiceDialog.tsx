'use client';

import { type ManualInvoiceInput, manualInvoiceInputSchema, type TallyError } from '@cz/contracts';
import { istDate } from '@cz/domain';
import { Button, Field, FileButton, FormGrid, KeyValueRow, Modal, Select, Stack, Text, TextInput, useToast } from '@cz/ui';
import { useForm } from '@/lib/form';
import { useOrders } from '../orders/queries';
import { useUploadInvoicePdf } from './queries';

// Orders an invoice can be typed in for: packed, paid in advance, or already carrying another slip's invoice.
const AWAITING = new Set(['Packed', 'Payment Confirmed', 'Invoice Generated', 'Dispatched']);
const MONEY = ['subtotal', 'discount', 'taxable', 'cgst', 'sgst', 'igst', 'total'] as const;
// A blank amount stays blank for the form's own message instead of passing as zero.
const amount = (value: string) => (value.trim() === '' ? Number.NaN : Number(value));
const LABELS: Record<(typeof MONEY)[number], string> = {
  subtotal: 'Subtotal (₹)',
  discount: 'Discount (₹)',
  taxable: 'Taxable value (₹)',
  cgst: 'CGST (₹)',
  sgst: 'SGST (₹)',
  igst: 'IGST (₹)',
  total: 'Invoice total (₹)',
};

// Typed in from Tally's PDF while Tally is out of reach; the next sync merges the voucher by its number.
export function ManualInvoiceDialog({
  order,
  from,
  onClose,
  onSave,
}: Readonly<{
  order?: { id: string; ref: string };
  from?: TallyError['invoice'];
  onClose: () => void;
  onSave: (input: ManualInvoiceInput) => Promise<unknown>;
}>) {
  const orders = useOrders({});
  const upload = useUploadInvoicePdf();
  const toast = useToast();
  const text = (value: number | undefined) => (value === undefined ? '' : String(value));
  const form = useForm(
    {
      orderId: order?.id ?? from?.orderId ?? '',
      number: from?.number ?? '',
      date: from?.date ?? istDate(new Date()),
      subtotal: text(from?.subtotal),
      discount: text(from?.discount ?? 0),
      taxable: text(from?.taxable),
      cgst: text(from?.cgst),
      sgst: text(from?.sgst),
      igst: text(from?.igst ?? 0),
      total: text(from?.total),
      transport: from?.transport ?? '',
      bookedTo: from?.bookedTo ?? '',
      lr: from?.lr ?? '',
      pdfPath: null as string | null,
      pdfName: '',
    },
    manualInvoiceInputSchema,
    (v): ManualInvoiceInput => ({
      orderId: v.orderId,
      number: v.number,
      date: v.date,
      subtotal: amount(v.subtotal),
      discount: amount(v.discount),
      taxable: amount(v.taxable),
      cgst: amount(v.cgst),
      sgst: amount(v.sgst),
      igst: amount(v.igst || '0'),
      total: amount(v.total),
      transport: v.transport,
      bookedTo: v.bookedTo,
      lr: v.lr,
      pdfPath: v.pdfPath,
      errorId: null,
    }),
  );
  const fixed = order ?? (from?.orderId ? { id: from.orderId, ref: from.orderRef } : null);
  const options = (orders.data?.items ?? []).filter((o) => AWAITING.has(o.status)).map((o) => ({ value: o.id, label: `${o.ref} · ${o.business}` }));

  return (
    <Modal
      title="Enter invoice manually"
      icon="PenLine"
      width={520}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button busy={form.busy} icon="Check" disabled={form.busy || upload.isPending} onClick={() => form.submit(onSave)}>
            Save invoice
          </Button>
        </>
      }
    >
      <Stack gap={12}>
        <Text size={11.5} tone="mid" leading="relaxed" block>
          Type the invoice in from Tally&apos;s PDF while Tally is out of reach. When the sync runs again, Tally&apos;s own voucher replaces it under the same
          number.
        </Text>
        {fixed ? (
          <KeyValueRow label="Order" value={fixed.ref} />
        ) : (
          <Field label="Order" required error={form.errors.orderId}>
            <Select value={form.values.orderId} onChange={(v) => form.set('orderId', v)} placeholder="Choose the order" options={options} />
          </Field>
        )}
        <FormGrid>
          <Field label="Tally invoice no." required error={form.errors.number}>
            <TextInput value={form.values.number} onChange={(v) => form.set('number', v)} placeholder="e.g. INV-8806" error={Boolean(form.errors.number)} />
          </Field>
          <Field label="Invoice date" required error={form.errors.date}>
            <TextInput type="date" value={form.values.date} onChange={(v) => form.set('date', v)} />
          </Field>
          {MONEY.map((key) => (
            <Field key={key} label={LABELS[key]} required={key === 'total'} error={form.errors[key]}>
              <TextInput type="number" value={form.values[key]} onChange={(v) => form.set(key, v)} error={Boolean(form.errors[key])} />
            </Field>
          ))}
          <Field label="Transport">
            <TextInput value={form.values.transport} onChange={(v) => form.set('transport', v)} />
          </Field>
          <Field label="Booked to">
            <TextInput value={form.values.bookedTo} onChange={(v) => form.set('bookedTo', v)} />
          </Field>
          <Field label="LR number" hint="Leave blank until the goods are dispatched">
            <TextInput value={form.values.lr} onChange={(v) => form.set('lr', v)} />
          </Field>
          <Field label="Invoice PDF" error={form.errors.pdfPath || form.errors.form}>
            <FileButton
              accept="application/pdf"
              size="sm"
              variant="outline"
              icon="FileText"
              disabled={upload.isPending}
              onFile={(file) =>
                upload.mutate(file, {
                  onSuccess: (path) => form.setValues((values) => ({ ...values, pdfPath: path, pdfName: file.name })),
                  onError: () => toast('Upload failed — try again', 'err'),
                })
              }
            >
              {upload.isPending ? 'Uploading…' : form.values.pdfName || 'Attach PDF'}
            </FileButton>
          </Field>
        </FormGrid>
      </Stack>
    </Modal>
  );
}
