'use client';

import { type InvoiceDetail, invoiceEditInputSchema } from '@cz/contracts';
import { Button, Callout, Field, FormGrid, Modal, Stack, Text, TextInput } from '@cz/ui';
import { useForm } from '@/lib/form';

export interface InvoiceEditDialogProps {
  invoice: InvoiceDetail;
  onClose: () => void;
  onSave: (input: { version: number; cgst: number; sgst: number; total: number; note: string }) => Promise<unknown>;
}

// A manual correction of the tax and total; after a packing change it opens on the restated figures for review.
export function InvoiceEditDialog({
  invoice,
  onClose,
  onSave,
}: Readonly<InvoiceEditDialogProps>) {
  const start = invoice.restated ?? invoice.figures;
  const form = useForm(
    { cgst: String(start.cgst), sgst: String(start.sgst), total: String(start.total), note: invoice.edited?.note ?? '' },
    invoiceEditInputSchema,
    (v) => ({ version: invoice.version, cgst: Number(v.cgst), sgst: Number(v.sgst), total: Number(v.total), note: v.note }),
  );
  return (
    <Modal
      title={`Edit ${invoice.ref}`}
      icon="Pencil"
      width={420}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button busy={form.busy} icon="Check" disabled={form.busy} onClick={() => form.submit(onSave)}>
            Save changes
          </Button>
        </>
      }
    >
      <Stack gap={12}>
        <Text size={11.5} tone="mid" leading="relaxed" block>
          Actual packed metres often differ from the order, so the invoice can be corrected before it goes to accounting.
        </Text>
        {invoice.restated && (
          <Callout icon="Info" tone="pending">
            The packing slip changed after this correction. These are the restated figures; save them or adjust.
          </Callout>
        )}
        <FormGrid>
          <Field label="CGST (₹)" error={form.errors.cgst}>
            <TextInput type="number" value={form.values.cgst} onChange={(v) => form.set('cgst', v)} error={Boolean(form.errors.cgst)} />
          </Field>
          <Field label="SGST (₹)" error={form.errors.sgst}>
            <TextInput type="number" value={form.values.sgst} onChange={(v) => form.set('sgst', v)} error={Boolean(form.errors.sgst)} />
          </Field>
        </FormGrid>
        <Field label="Invoice total (₹)" error={form.errors.total}>
          <TextInput type="number" value={form.values.total} onChange={(v) => form.set('total', v)} error={Boolean(form.errors.total)} />
        </Field>
        <Field label="Note" error={form.errors.note || form.errors.form}>
          <TextInput value={form.values.note} onChange={(v) => form.set('note', v)} placeholder="Reason for the correction" />
        </Field>
      </Stack>
    </Modal>
  );
}
