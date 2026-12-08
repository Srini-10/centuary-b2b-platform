'use client';

import { type Agent, type AgentInput, agentInputSchema, type Credentials } from '@cz/contracts';
import { Button, Field, Modal, Stack, TextArea, TextInput, useToast } from '@cz/ui';
import { useForm } from '@/lib/form';
import { useCreateAgent, useUpdateAgent } from './queries';

const FIELDS: { key: keyof AgentInput; label: string; placeholder?: string; hint?: string }[] = [
  { key: 'name', label: 'Full name' },
  { key: 'agency', label: 'Agency name', placeholder: 'e.g. Ramesh Textile Agency' },
  {
    key: 'gstPan',
    label: 'GST no. / PAN',
    placeholder: '33AAGCR4471F1Z5 or ABCDE1234F',
    hint: 'GSTIN (15 chars, e.g. 33AAGCR4471F1Z5) or PAN (10 chars, e.g. ABCDE1234F) — auto-uppercased',
  },
  { key: 'mobile', label: 'Mobile', placeholder: '+91' },
  { key: 'territory', label: 'Territory', placeholder: 'e.g. Erode' },
];

export interface AgentDialogProps {
  agent: Agent | null;
  onClose: () => void;
  onIssued: (credentials: Credentials) => void;
}

export function AgentDialog({ agent, onClose, onIssued }: Readonly<AgentDialogProps>) {
  const toast = useToast();
  const initial: AgentInput = {
    name: agent?.name ?? '',
    agency: agent?.agency ?? '',
    gstPan: agent?.gstPan ?? '',
    mobile: agent?.mobile ?? '',
    territory: agent?.territory ?? '',
    address: agent?.address ?? '',
  };
  const form = useForm(initial, agentInputSchema);
  const create = useCreateAgent();
  const update = useUpdateAgent();

  const submit = () =>
    form.submit(async (input) => {
      if (agent) {
        await update.mutateAsync({ id: agent.id, input });
        toast('Agent updated');
        return onClose();
      }
      const created = await create.mutateAsync(input);
      toast('Agent created');
      onIssued(created.credentials);
    });

  return (
    <Modal
      title={agent ? 'Edit agent' : 'Add agent'}
      icon="UserCog"
      width={440}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button busy={form.busy} icon="Check" disabled={form.busy} onClick={submit}>
            {agent ? 'Save changes' : 'Create & generate login'}
          </Button>
        </>
      }
    >
      <Stack gap={13}>
        {FIELDS.map(({ key, label, placeholder, hint }) => (
          <Field key={key} label={label} required hint={hint} error={form.errors[key]}>
            <TextInput value={form.values[key]} onChange={(value) => form.set(key, value)} placeholder={placeholder} />
          </Field>
        ))}
        <Field label="Address" required error={form.errors.address ?? form.errors.form}>
          <TextArea value={form.values.address} onChange={(value) => form.set('address', value)} rows={2} />
        </Field>
      </Stack>
    </Modal>
  );
}

