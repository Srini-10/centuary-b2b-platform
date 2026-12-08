'use client';

import { type Credentials, type StaffInput, staffInputSchema, type StaffUser } from '@cz/contracts';
import { ROLES, STAFF_ROLES } from '@cz/domain';
import { Button, Field, Modal, Select, Stack, TextInput, useToast } from '@cz/ui';
import { useForm } from '@/lib/form';
import { useCreateStaff, useUpdateStaff } from './queries';

export function StaffDialog({
  user,
  self,
  onClose,
  onIssued,
}: Readonly<{ user: StaffUser | null; self: boolean; onClose: () => void; onIssued: (credentials: Credentials) => void }>) {
  const toast = useToast();
  const form = useForm<StaffInput>({ name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? 'sales' }, staffInputSchema);
  const create = useCreateStaff();
  const update = useUpdateStaff();
  const { values, set, errors } = form;

  const submit = () =>
    form.submit(async (input) => {
      if (user) {
        await update.mutateAsync({ id: user.id, input });
        toast('Staff user updated');
        return onClose();
      }
      const created = await create.mutateAsync(input);
      toast('Staff user created');
      onIssued(created.credentials);
    });

  return (
    <Modal
      title={user ? 'Edit staff user' : 'Add staff user'}
      icon="ShieldCheck"
      width={440}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button busy={form.busy} icon="Check" disabled={form.busy} onClick={submit}>
            {user ? 'Save changes' : 'Create & generate login'}
          </Button>
        </>
      }
    >
      <Stack gap={13}>
        <Field label="Full name" required error={errors.name}>
          <TextInput value={values.name} onChange={(value) => set('name', value)} />
        </Field>
        <Field label="Email" required hint="Used to sign in to the admin portal" error={errors.email}>
          <TextInput type="email" value={values.email} onChange={(value) => set('email', value)} placeholder="name@centuary.in" />
        </Field>
        <Field label="Role" required hint={self ? 'You cannot change your own role' : ROLES[values.role].desc} error={errors.role ?? errors.form}>
          <Select
            value={values.role}
            disabled={self}
            onChange={(value) => set('role', value as StaffInput['role'])}
            options={STAFF_ROLES.map((role) => ({ value: role, label: ROLES[role].label }))}
          />
        </Field>
      </Stack>
    </Modal>
  );
}
