'use client';

import type { SampleRequest } from '@cz/contracts';
import { Badge, Button, copyText, Inline, Modal, Panel, Stack, Text, useToast } from '@cz/ui';

interface DispatchDialogProps {
  readonly sample: SampleRequest;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
  readonly loading?: boolean;
}

export function DispatchDialog({
  sample,
  onClose,
  onConfirm,
  loading = false,
}: DispatchDialogProps) {
  const toast = useToast();
  const partyName = sample.forSelf ? `Self · ${sample.agentName}` : (sample.business ?? '—');
  const fullAddress = [sample.address, sample.city].filter(Boolean).join(', ');
  const contactText = [sample.contact, sample.mobile].filter(Boolean).join(' · ');

  const handleCopy = async () => {
    const lines = [
      `Deliver To: ${partyName}`,
      contactText ? `Attn: ${contactText}` : '',
      fullAddress ? `Address: ${fullAddress}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await copyText(lines);
      toast('Delivery address copied to clipboard');
    } catch {
      toast('Failed to copy to clipboard');
    }
  };

  return (
    <Modal
      title={`Dispatch sample · ${sample.ref}`}
      icon="Truck"
      width={480}
      onClose={onClose}
      footer={
        <Inline gap={8} justify="end">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" icon="Send" onClick={onConfirm} disabled={loading}>
            Confirm dispatch
          </Button>
        </Inline>
      }
    >
      <Stack gap={13}>
        <Panel shaded>
          <Stack gap={6}>
            <Inline justify="between" align="center">
              <Text size={11} weight="bold" tone="soft">
                COURIER DELIVERY ADDRESS
              </Text>
              {(fullAddress || contactText) && (
                <Button size="sm" variant="ghost" icon="Copy" onClick={handleCopy}>
                  Copy address
                </Button>
              )}
            </Inline>
            <Text size={13} weight="bold">
              {partyName}
            </Text>
            {contactText && (
              <Text size={12} tone="soft">
                {`Contact: ${contactText}`}
              </Text>
            )}
            <Text size={12.5} leading="normal">
              {fullAddress || 'No registered address on file. Please check with the party.'}
            </Text>
          </Stack>
        </Panel>

        <Stack gap={6}>
          <Text size={11} weight="bold" tone="soft">
            FABRICS TO PACK ({sample.products.length})
          </Text>
          <Inline gap={4}>
            {sample.products.map((p) => (
              <Badge key={p.id} tone="mute">
                {p.name}
              </Badge>
            ))}
          </Inline>
        </Stack>

        {sample.notes && (
          <Stack gap={4}>
            <Text size={11} weight="bold" tone="soft">
              BUYER NOTES
            </Text>
            <Panel>
              <Text size={12} tone="soft">
                {sample.notes}
              </Text>
            </Panel>
          </Stack>
        )}
      </Stack>
    </Modal>
  );
}
