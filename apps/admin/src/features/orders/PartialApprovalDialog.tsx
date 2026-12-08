'use client';

import type { OrderDetail } from '@cz/contracts';
import { INR, unitAbbr, variantText } from '@cz/domain';
import { Button, Inline, Modal, Panel, SegmentedControl, Stack, Text, TextInput } from '@cz/ui';
import { useState } from 'react';

type Decision = { ok: boolean; reason: string };

export interface PartialApprovalDialogProps {
  order: OrderDetail;
  busy: boolean;
  onClose: () => void;
  onConfirm: (lines: Decision[], allRejected: boolean) => void;
}

// Approve or reject each line; rejecting every line rejects the whole order.
export function PartialApprovalDialog({
  order,
  busy,
  onClose,
  onConfirm,
}: Readonly<PartialApprovalDialogProps>) {
  const [lines, setLines] = useState<Decision[]>(order.lines.map(() => ({ ok: true, reason: '' })));
  const invalid = lines.some((line) => !line.ok && !line.reason.trim());
  const allRejected = lines.every((line) => !line.ok);
  const update = (index: number, patch: Partial<Decision>) =>
    setLines(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  return (
    <Modal
      title="Partial approval"
      icon="ListChecks"
      width={580}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            icon="Check"
            disabled={invalid}
            busy={busy}
            onClick={() =>
              onConfirm(
                lines.map((line) => ({ ...line, reason: line.reason.trim() })),
                allRejected,
              )
            }
          >
            {allRejected ? 'Reject entire order' : 'Confirm decisions'}
          </Button>
        </>
      }
    >
      <Stack gap={12}>
        <Text size={12} tone="soft">
          Approve or reject each line. Rejected lines need a reason the customer will see.
        </Text>
        {order.lines.map((line, i) => (
          <Panel key={line.id} roomy>
            <Stack gap={9}>
              <Inline justify="between">
                <div>
                  <Text size={13} weight="semi" block>
                    {line.name}
                  </Text>
                  <Text size={11} tone="soft" block>
                    {[variantText(line), `${line.qty} ${unitAbbr(line.unit)}`, INR(line.qty * line.price)].filter(Boolean).join(' · ')}
                  </Text>
                </div>
                <SegmentedControl
                  label={`Decision for ${line.name}`}
                  value={lines[i]!.ok ? 'ok' : 'no'}
                  onChange={(key) => update(i, { ok: key === 'ok' })}
                  options={[
                    { key: 'ok', label: 'Approve' },
                    { key: 'no', label: 'Reject' },
                  ]}
                />
              </Inline>
              {!lines[i]!.ok && (
                <TextInput
                  value={lines[i]!.reason}
                  onChange={(reason) => update(i, { reason })}
                  placeholder="Rejection reason (required)"
                  error={!lines[i]!.reason.trim()}
                />
              )}
            </Stack>
          </Panel>
        ))}
      </Stack>
    </Modal>
  );
}
