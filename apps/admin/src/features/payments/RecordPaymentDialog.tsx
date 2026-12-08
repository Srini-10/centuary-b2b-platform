'use client';

import { type PaymentQueueRow, type PaymentRecord, paymentInputSchema } from '@cz/contracts';
import { fmtDT, INR, PAY_METHODS, type PayMethod } from '@cz/domain';
import { Badge, Button, Field, Figure, FormGrid, KeyValueRow, Modal, Select, Stack, Text, TextInput } from '@cz/ui';
import { useForm } from '@/lib/form';

export interface RecordPaymentDialogProps {
  invoice: Pick<PaymentQueueRow, 'number' | 'total' | 'paid' | 'version'>;
  // A receipt that failed to sync from Tally starts from what Tally sent.
  initial?: { method: PayMethod; ref: string; amount: number; notes?: string };
  history?: readonly PaymentRecord[];
  viewOnly?: boolean;
  onClose: () => void;
  onSave?: (input: { version: number; method: PayMethod; ref: string; amount: number; notes: string }) => Promise<unknown>;
}

// Parties pay outside the platform; the office records each receipt, never more than the balance.
export function RecordPaymentDialog({
  invoice,
  initial,
  history,
  viewOnly,
  onClose,
  onSave,
}: Readonly<RecordPaymentDialogProps>) {
  const balance = Math.round((invoice.total - invoice.paid) * 100) / 100;
  const form = useForm(
    { method: initial?.method ?? ('Bank Transfer' as PayMethod), ref: initial?.ref ?? '', amount: String(initial?.amount ?? balance), notes: initial?.notes ?? '' },
    paymentInputSchema.refine((input) => input.amount <= balance, { message: `Amount exceeds balance of ${INR(balance)}`, path: ['amount'] }),
    (v) => ({ version: invoice.version, method: v.method, ref: v.ref, amount: Number(v.amount), notes: v.notes }),
  );
  const title = viewOnly ? `Payment details — ${invoice.number}` : `Record payment — ${invoice.number}`;
  return (
    <Modal
      title={title}
      icon="Landmark"
      width={500}
      onClose={onClose}
      footer={
        viewOnly ? (
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button busy={form.busy} icon="Check" disabled={form.busy} onClick={() => onSave && form.submit(onSave)}>
              Save payment
            </Button>
          </>
        )
      }
    >
      <Stack gap={13}>
        <FormGrid>
          <KeyValueRow label="Invoice total" value={INR(invoice.total)} />
          <KeyValueRow
            label="Balance due"
            value={
              <Figure weight="bold" tone="primary">
                {INR(balance)}
              </Figure>
            }
          />
        </FormGrid>
        {!viewOnly && (
          <>
            <Field label="Payment method">
              <Select value={form.values.method} onChange={(v) => form.set('method', v as PayMethod)} options={PAY_METHODS} />
            </Field>
            <Field label="Reference no." required error={form.errors.ref}>
              <TextInput value={form.values.ref} onChange={(v) => form.set('ref', v)} placeholder="UTR / cheque / UPI ref" error={Boolean(form.errors.ref)} />
            </Field>
            <Field label="Amount received (₹)" required error={form.errors.amount}>
              <TextInput type="number" value={form.values.amount} onChange={(v) => form.set('amount', v)} error={Boolean(form.errors.amount)} />
            </Field>
            <Field label="Narration" error={form.errors.notes || form.errors.form}>
              <TextInput value={form.values.notes} onChange={(v) => form.set('notes', v)} placeholder="Tally narration or payment notes" />
            </Field>
          </>
        )}
        {history && history.length > 0 && (
          <Stack gap={6}>
            <Text size={11.5} weight="bold" tone="soft">
              Recorded &amp; Tally payments ({history.length})
            </Text>
            {history.map((p) => (
              <div
                key={p.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid var(--cz-color-border)',
                  background: 'var(--cz-color-bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Badge tone="mute">{p.method}</Badge>
                    <Text mono size={11.5}>
                      {p.ref}
                    </Text>
                  </div>
                  <Figure weight="bold">{INR(p.amount)}</Figure>
                </div>
                <Text size={11} tone="soft">
                  {fmtDT(p.receivedAt)}
                </Text>
                {p.notes && (
                  <Text size={11.5}>
                    {p.notes}
                  </Text>
                )}
              </div>
            ))}
          </Stack>
        )}
      </Stack>
    </Modal>
  );
}
