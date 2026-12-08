'use client';

import { type Category, categoryInputSchema } from '@cz/contracts';
import { Button, CheckList, Field, Modal, Stack, TextArea, TextInput, useToast } from '@cz/ui';
import { useForm } from '@/lib/form';
import { useProducts, useSetProductCategory } from '../products/queries';
import { useSaveCategory } from './queries';

export interface CategoryDialogProps {
  category: Category | null;
  onClose: () => void;
}

export function CategoryDialog({ category, onClose }: Readonly<CategoryDialogProps>) {
  const toast = useToast();
  const form = useForm({ name: category?.name ?? '', description: category?.description ?? '' }, categoryInputSchema);
  const save = useSaveCategory();
  const products = useProducts({});
  const assign = useSetProductCategory();
  const all = products.data?.items ?? [];
  const mapped = all.filter((product) => product.categoryId === category?.id);

  const submit = () =>
    form.submit(async (input) => {
      await save.mutateAsync({ id: category?.id, input });
      toast(category ? 'Under group updated' : 'Under group created');
      onClose();
    });

  return (
    <Modal
      title={category ? 'Edit under group' : 'Add under group'}
      icon="Tags"
      width={520}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button busy={form.busy} icon="Check" disabled={form.busy} onClick={submit}>
            {category ? 'Save changes' : 'Create group'}
          </Button>
        </>
      }
    >
      <Stack gap={13}>
        <Field label="Name" required error={form.errors.name ?? form.errors.form}>
          <TextInput value={form.values.name} onChange={(value) => form.set('name', value)} />
        </Field>
        <Field label="Description">
          <TextArea value={form.values.description} onChange={(value) => form.set('description', value)} rows={2} />
        </Field>
        {category && (
          <Field label={`Mapped products (${mapped.length})`} hint="Tick a product to keep it here; untick to move it to Uncategorised via the product form.">
            <CheckList
              items={all.map((product) => ({ key: product.id, label: `${product.name} (${product.shortNo})`, on: product.categoryId === category.id }))}
              onToggle={async (id, on) => {
                const product = all.find((p) => p.id === id)!;
                try {
                  await assign.mutateAsync({ id, categoryId: on ? category.id : null });
                  toast(on ? `${product.name} mapped to ${category.name}` : `${product.name} moved out`);
                } catch (error) {
                  toast(error instanceof Error ? error.message : `${product.name} could not be moved`, 'err');
                }
              }}
            />
          </Field>
        )}
      </Stack>
    </Modal>
  );
}
