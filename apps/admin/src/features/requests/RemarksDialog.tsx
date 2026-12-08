'use client';

import { fmtDate } from '@cz/domain';
import { Button, KeyValueRow, Modal, Panel, Stack, Text } from '@cz/ui';

export interface RemarksDialogProps {
  request: { ref: string; forSelf: boolean; agentName: string | null; business: string | null; raisedBy: string; createdAt: string; notes: string };
  categories?: string;
  onClose: () => void;
}

// A request's remarks in full, with who it was for and who raised it.
export function RemarksDialog({
  request,
  categories,
  onClose,
}: Readonly<RemarksDialogProps>) {
  return (
    <Modal
      title={`Remarks · ${request.ref}`}
      icon="MessageSquare"
      width={440}
      onClose={onClose}
      footer={
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      }
    >
      <Stack gap={11}>
        <KeyValueRow label="Requested for" value={request.forSelf ? `Self · ${request.agentName}` : (request.business ?? '—')} />
        <KeyValueRow label="Raised by" value={`${request.raisedBy} · ${fmtDate(request.createdAt)}`} />
        {categories && <KeyValueRow label="Categories" value={categories} />}
        <Panel shaded>
          <Text size={12.5} leading="loose">
            {request.notes}
          </Text>
        </Panel>
      </Stack>
    </Modal>
  );
}
