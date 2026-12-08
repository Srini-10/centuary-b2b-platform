'use client';

import { type Salesperson, salespersonInputSchema } from '@cz/contracts';
import { Button, Field, Modal, TextInput, useToast } from '@cz/ui';
import { useForm } from '@/lib/form';
import { useSaveSalesperson } from './queries';

export function SalespersonDialog({ person, onClose }: Readonly<{ person: Salesperson | null; onClose: () => void }>) {
  const toast = useToast();
  const form = useForm({ name: person?.name ?? '' }, salespersonInputSchema);
  const save = useSaveSalesperson();

  const submit = () =>
    form.submit(async ({ name }) => {
      await save.mutateAsync({ id: person?.id, input: { name, active: person?.active ?? true } });
      toast(person ? 'Salesperson updated' : 'Salesperson added');
      onClose();
    });

  return (
    <Modal
      title={person ? 'Rename salesperson' : 'Add salesperson'}
      icon="UserRound"
      width={420}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button busy={form.busy} icon="Check" disabled={form.busy} onClick={submit}>
            {person ? 'Save changes' : 'Add salesperson'}
          </Button>
        </>
      }
    >
      <Field label="Name" required hint="Shown when the office places an order on a party's behalf" error={form.errors.name ?? form.errors.form}>
        <TextInput value={form.values.name} onChange={(value) => form.set('name', value)} />
      </Field>
    </Modal>
  );
}
