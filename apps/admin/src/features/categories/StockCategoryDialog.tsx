'use client';

import { type StockCategory, stockCategoryInputSchema } from '@cz/contracts';
import { Button, Field, Modal, Stack, TextInput, useToast } from '@cz/ui';
import { useForm } from '@/lib/form';
import { useSaveStockCategory } from './queries';

export interface StockCategoryDialogProps {
  category: StockCategory | null;
  onClose: () => void;
}

// A Tally stock category: a name and nothing else, written into each enabled company by the connector.
export function StockCategoryDialog({ category, onClose }: Readonly<StockCategoryDialogProps>) {
  const toast = useToast();
  const form = useForm({ name: category?.name ?? '' }, stockCategoryInputSchema);
  const save = useSaveStockCategory();

  const submit = () =>
    form.submit(async (input) => {
      await save.mutateAsync({ id: category?.id, input });
      toast(category ? 'Category renamed' : 'Category created');
      onClose();
    });

  return (
    <Modal
      title={category ? 'Rename category' : 'Add category'}
      icon="Tag"
      width={460}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button busy={form.busy} icon="Check" disabled={form.busy} onClick={submit}>
            {category ? 'Save changes' : 'Create category'}
          </Button>
        </>
      }
    >
      <Stack gap={13}>
        <Field label="Name" required error={form.errors.name ?? form.errors.form} hint="Written into Tally as the Category on each stock item filed under it.">
          <TextInput value={form.values.name} onChange={(value) => form.set('name', value)} />
        </Field>
      </Stack>
    </Modal>
  );
}
