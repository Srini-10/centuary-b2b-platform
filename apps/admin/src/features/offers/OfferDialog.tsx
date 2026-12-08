'use client';

import { type Offer, offerInputSchema } from '@cz/contracts';
import type { OfferType } from '@cz/domain';
import { Button, Field, FormGrid, Modal, Select, Stack, TextInput, Toggle } from '@cz/ui';
import { useForm } from '@/lib/form';

const OFFER_TYPE_OPTIONS: { value: OfferType; label: string }[] = [
  { value: 'proforma', label: 'Proforma advance (Proforma pay mode)' },
  { value: 'volume', label: 'Volume discount (order value threshold)' },
  { value: 'general', label: 'General offer (automatic on qualifying orders)' },
];

export interface OfferDialogProps {
  offer: Offer | null;
  onClose: () => void;
  onSave: (input: { label: string; type: OfferType; minAmount: number; pct: number; note: string; active: boolean }) => Promise<unknown>;
}

export function OfferDialog({ offer, onClose, onSave }: Readonly<OfferDialogProps>) {
  const form = useForm(
    {
      label: offer?.label ?? '',
      type: offer?.type ?? ('proforma' as OfferType),
      minAmount: String(offer?.minAmount ?? 100000),
      pct: String(offer?.pct ?? 5),
      note: offer?.note ?? '',
      active: offer?.active ?? true,
    },
    offerInputSchema,
    (v) => ({ label: v.label, type: v.type as OfferType, minAmount: Number(v.minAmount), pct: Number(v.pct), note: v.note, active: v.active }),
  );
  return (
    <Modal
      title={offer ? 'Edit offer' : 'Add offer'}
      icon="BadgePercent"
      width={460}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button busy={form.busy} icon="Check" disabled={form.busy || !form.values.label.trim() || Number(form.values.pct) <= 0} onClick={() => form.submit(onSave)}>
            {offer ? 'Save changes' : 'Create offer'}
          </Button>
        </>
      }
    >
      <Stack gap={13}>
        <Field label="Offer name" required error={form.errors.label}>
          <TextInput value={form.values.label} onChange={(v) => form.set('label', v)} placeholder="e.g. Wholesale Volume 2%" error={Boolean(form.errors.label)} />
        </Field>
        <Field label="Offer type" error={form.errors.type}>
          <Select value={form.values.type} onChange={(v) => form.set('type', v as OfferType)} options={OFFER_TYPE_OPTIONS} />
        </Field>
        <FormGrid>
          <Field label="Minimum order value (₹)" error={form.errors.minAmount}>
            <TextInput type="number" value={form.values.minAmount} onChange={(v) => form.set('minAmount', v)} error={Boolean(form.errors.minAmount)} />
          </Field>
          <Field label="Discount %" error={form.errors.pct}>
            <TextInput type="number" value={form.values.pct} onChange={(v) => form.set('pct', v)} error={Boolean(form.errors.pct)} />
          </Field>
        </FormGrid>
        <Field label="Note" error={form.errors.note || form.errors.form}>
          <TextInput value={form.values.note} onChange={(v) => form.set('note', v)} placeholder="Shown to the customer" />
        </Field>
        <Toggle
          on={form.values.active}
          onChange={(v) => form.set('active', v)}
          label="Offer active"
          caption={form.values.active ? 'Applied automatically on qualifying orders' : 'Paused'}
        />
      </Stack>
    </Modal>
  );
}
