'use client';

import type { CustomerDetail } from '@cz/contracts';
import { Button, Field, KeyValueRow, Modal, Select, Stack, useConfirm, useToast } from '@cz/ui';
import { useState } from 'react';
import { useAgentOptions } from '../agents/queries';
import { useTransferCustomer } from './queries';

export function TransferDialog({ customer, onClose }: Readonly<{ customer: CustomerDetail; onClose: () => void }>) {
  const toast = useToast();
  const confirm = useConfirm();
  const agents = useAgentOptions();
  const transfer = useTransferCustomer();
  const [agentId, setAgentId] = useState('');
  const current = customer.agentName ?? 'Direct party';
  const choices = (agents.data?.items ?? []).filter((agent) => agent.id !== customer.agentId && agent.status === 'active');

  const done = () => {
    const next = choices.find((agent) => agent.id === agentId)!;
    confirm({
      title: 'Transfer customer?',
      danger: true,
      confirmLabel: 'Transfer',
      body: `${customer.business} will move from ${current} to ${next.name}. Their orders and outstanding move with them.`,
      onConfirm: () =>
        transfer.mutate(
          { id: customer.id, agentId },
          {
            onSuccess: () => {
              toast(`Customer transferred to ${next.name}`);
              onClose();
            },
            onError: (error) => toast(error.message, 'err'),
          },
        ),
    });
  };

  return (
    <Modal
      title="Transfer to another agent"
      icon="ArrowLeftRight"
      width={420}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button icon="ArrowLeftRight" disabled={!agentId} onClick={done}>
            Transfer customer
          </Button>
        </>
      }
    >
      <Stack gap={13}>
        <KeyValueRow label="Customer" value={customer.business} />
        <KeyValueRow label="Current agent" value={current} />
        <Field label="New agent" required>
          <Select value={agentId} onChange={setAgentId} placeholder="Choose agent" options={choices.map((agent) => ({ value: agent.id, label: `${agent.name} — ${agent.territory}` }))} />
        </Field>
      </Stack>
    </Modal>
  );
}
