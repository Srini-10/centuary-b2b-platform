'use client';

import { advanceInputSchema, type OrderDetail } from '@cz/contracts';
import { INR, PAY_METHODS, type PayMethod } from '@cz/domain';
import { Button, Field, Figure, KeyValueRow, Modal, Select, Stack, TextInput } from '@cz/ui';
import { useForm } from '@/lib/form';

export interface ProformaVerifyDialogProps {
  order: OrderDetail;
  onClose: () => void;
  onSave: (input: { version: number; method: PayMethod; ref: string; amount: number; notes: string }) => Promise<unknown>;
}

// The advance a proforma asked for arrives outside the platform; the office records it and the order moves on.
export function ProformaVerifyDialog({
  order,
  onClose,
  onSave,
}: Readonly<ProformaVerifyDialogProps>) {
  const form = useForm(
    { method: 'Bank Transfer' as PayMethod, ref: '', amount: String(order.proformaDue), notes: '' },
    advanceInputSchema,
    (v) => ({ version: order.version, method: v.method, ref: v.ref, amount: Number(v.amount), notes: v.notes }),
  );
  return (
    <Modal
      title="Confirm proforma advance"
      icon="BadgeCheck"
      width={440}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button busy={form.busy} icon="Check" disabled={form.busy} onClick={() => form.submit(onSave)}>
            Confirm payment
          </Button>
        </>
      }
    >
      <Stack gap={13}>
        <KeyValueRow label="Order" value={order.ref} />
        <KeyValueRow label="Advance expected" value={<Figure weight="bold">{INR(order.proformaDue)}</Figure>} />
        {order.proforma && <KeyValueRow label="Proforma offer" value={order.proforma.label} />}
        <Field label="Payment method">
          <Select value={form.values.method} onChange={(v) => form.set('method', v as PayMethod)} options={PAY_METHODS} />
        </Field>
        <Field label="Reference no." required error={form.errors.ref}>
          <TextInput value={form.values.ref} onChange={(v) => form.set('ref', v)} placeholder="UTR / UPI ref" error={Boolean(form.errors.ref)} />
        </Field>
        <Field label="Amount received (₹)" required error={form.errors.amount}>
          <TextInput type="number" value={form.values.amount} onChange={(v) => form.set('amount', v)} error={Boolean(form.errors.amount)} />
        </Field>
        <Field label="Notes" error={form.errors.notes || form.errors.form}>
          <TextInput value={form.values.notes} onChange={(v) => form.set('notes', v)} placeholder="Optional" />
        </Field>
      </Stack>
    </Modal>
  );
}
