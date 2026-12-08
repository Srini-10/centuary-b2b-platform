'use client';

import type { ConfirmBrakeInput, TallyError } from '@cz/contracts';
import { Button, Card, Field, Inline, Modal, Stack, Text, TextInput, useToast } from '@cz/ui';
import { useState } from 'react';

interface BrakePayload {
  orderIds?: string[];
  ordersSnapshot?: Array<{ id: string; orderNumber: number; tallySoNumber?: string }>;
}

export function ConfirmBrakeDialog({
  error,
  onClose,
  onConfirm,
}: Readonly<{
  error: TallyError;
  onClose: () => void;
  onConfirm: (input: ConfirmBrakeInput) => Promise<unknown>;
}>) {
  const toast = useToast();
  const [confirmation, setConfirmation] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const raw = error as unknown as { payload?: BrakePayload };
  const payload = raw.payload ?? {};
  const orderIds: string[] = payload.orderIds ?? [];
  const snapshot: Array<{ id: string; orderNumber: number; tallySoNumber?: string }> = payload.ordersSnapshot ?? [];

  const isValidToken = confirmation.trim() === 'CONFIRM_CANCEL';
  const isValidReason = reason.trim().length >= 3;
  const canSubmit = isValidToken && isValidReason && !busy && orderIds.length > 0;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    try {
      await onConfirm({
        confirmation: 'CONFIRM_CANCEL',
        reason: reason.trim(),
        orderIds,
      });
      toast(`Confirmed cancellation of ${orderIds.length} orders`, 'ok');
      onClose();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Failed to confirm cancellations', 'err');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Confirm Mass Order Cancellations"
      onClose={onClose}
      footer={
        <Inline gap={8} justify="end">
          <Button variant="ghost" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={!canSubmit}
            busy={busy}
            onClick={handleSubmit}
          >
            Confirm Cancellations
          </Button>
        </Inline>
      }
    >
      <Stack gap={14}>
        <Text size={13} tone="soft">
          The safety brake paused automatic cancellation because multiple orders were reported missing in Tally simultaneously.
          Review the affected orders below before confirming manual cancellation in the platform.
        </Text>

        <Card pad={10}>
          <Text size={12} weight="semi">
            Orders Flagged by Brake ({orderIds.length}):
          </Text>
          <Stack gap={4}>
            {snapshot.length > 0 ? (
              snapshot.map((s) => (
                <Text key={s.id} size={12}>
                  • Sales Order {s.tallySoNumber ? s.tallySoNumber : `#${s.orderNumber}`}
                </Text>
              ))
            ) : (
              <Text size={12}>
                {orderIds.map((id) => `• ${id}`).join('\n')}
              </Text>
            )}
          </Stack>
        </Card>

        <Field
          label="Verification Reason"
          hint="Explain who verified the deletion in Tally and why (minimum 3 characters)"
          error={reason.length > 0 && !isValidReason ? 'Reason must be at least 3 characters' : undefined}
        >
          <TextInput
            placeholder="e.g., Verified by accountant; orders deleted in Tally"
            value={reason}
            onChange={setReason}
            disabled={busy}
          />
        </Field>

        <Field
          label="Type CONFIRM_CANCEL to proceed"
          hint="This action will permanently mark all flagged orders as Cancelled"
          error={confirmation.length > 0 && !isValidToken ? 'Must type exact token CONFIRM_CANCEL' : undefined}
        >
          <TextInput
            placeholder="CONFIRM_CANCEL"
            value={confirmation}
            onChange={setConfirmation}
            disabled={busy}
          />
        </Field>
      </Stack>
    </Modal>
  );
}
