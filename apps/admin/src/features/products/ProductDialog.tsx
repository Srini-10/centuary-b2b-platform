'use client';

import { type Category, IMAGE_TYPES, imageUploadInputSchema, type Product, type ProductInput, productInputSchema } from '@cz/contracts';
import { GST_RATES, STOCK_STATUSES, unitName, UNITS } from '@cz/domain';
import { Button, Callout, Field, FileButton, FormGrid, Grid, Inline, Modal, ProductImage, Select, Stack, TextArea, TextInput, Toggle, useToast } from '@cz/ui';
import { useState } from 'react';
import { useForm } from '@/lib/form';
import { useProductTallyLists, useSaveProduct, useUploadProductImage } from './queries';

export const STOCK_LABELS = { in: 'In stock', low: 'Low stock', out: 'Out of stock' } as const;

const MAX_IMAGES = 5;

// A new quality starts with these; Batch stays off until the office turns it on. Colour, size and GSM are no longer edited here.
const blank = (categoryId: string | null): ProductInput => ({
  name: '',
  shortNo: '',
  categoryId,
  wth: 2,
  unit: 'Meters',
  price: 100,
  gstRate: 5,
  batchEnabled: false,
  sortNo: '',
  tallyCategory: '',
  benchmark: 800,
  stockStatus: 'in',
  active: true,
  description: '',
  imagePath: null,
  imagePaths: [],
});

const toInput = (p: Product): ProductInput => ({
  name: p.name,
  shortNo: p.shortNo,
  categoryId: p.categoryId,
  wth: p.wth,
  unit: p.unit,
  price: p.price,
  gstRate: p.gstRate,
  batchEnabled: p.batchEnabled,
  sortNo: p.sortNo,
  tallyCategory: p.tallyCategory,
  benchmark: p.benchmark,
  stockStatus: p.stockStatus ?? 'in',
  active: p.active,
  description: p.description,
  imagePath: p.imagePath,
  imagePaths: p.imagePaths ?? (p.imagePath ? [p.imagePath] : []),
});

function computeStockStatus(qty: number | null, benchmark: number): 'out' | 'low' | 'in' | null {
  if (qty == null) return null;
  if (qty <= 0) return 'out';
  if (qty <= benchmark) return 'low';
  return 'in';
}

export function ProductDialog({
  product,
  categories,
  onClose,
}: Readonly<{ product: Product | null; categories: readonly Category[]; onClose: () => void }>) {
  const toast = useToast();
  const form = useForm(product ? toInput(product) : blank(categories[0]?.id ?? null), productInputSchema);
  // previews mirrors imagePaths in order; null slots show the placeholder.
  const [previews, setPreviews] = useState<(string | null)[]>(() => {
    const initial = product?.imagePaths ?? (product?.imagePath ? [product.imagePath] : []);
    // Build public URL previews from the paths already stored on the product.
    // imagePaths stores storage paths; imageUrl is the public CDN URL for the first image.
    // For extra images we fall back to showing no preview until they upload.
    const urls: (string | null)[] = initial.map((_, i) => (i === 0 ? (product?.imageUrl ?? null) : null));
    return urls;
  });
  const save = useSaveProduct();
  const tallyLists = useProductTallyLists();
  const upload = useUploadProductImage();
  const { values, set, errors } = form;
  const perUnit = unitName(values.unit);
  // The stock categories Tally holds; one the product already has stays on offer even if Tally no longer lists it.
  const categoryNames = tallyLists.data?.stockCategories ?? [];
  const categoryOptions = [...new Set([...categoryNames, ...(values.tallyCategory ? [values.tallyCategory] : [])])];

  const effectiveQty = product?.stockQty ?? null;
  const calculatedStatus = computeStockStatus(effectiveQty, values.benchmark);
  const isOverridden = calculatedStatus != null && values.stockStatus !== calculatedStatus;

  const pickImage = (index: number) => (file: File) => {
    const checked = imageUploadInputSchema.safeParse({ contentType: file.type, size: file.size });
    if (!checked.success) return toast(checked.error.issues[0]!.message, 'err');
    upload.mutate(file, {
      onSuccess: ({ path, url }) => {
        const newPaths = [...values.imagePaths];
        const newPreviews = [...previews];
        if (index < newPaths.length) {
          newPaths[index] = path;
          newPreviews[index] = url;
        } else {
          newPaths.push(path);
          newPreviews.push(url);
        }
        set('imagePath', newPaths[0] ?? null);
        set('imagePaths', newPaths);
        setPreviews(newPreviews);
      },
      onError: () => toast('Upload failed — try again', 'err'),
    });
  };

  const removeImage = (index: number) => {
    const newPaths = values.imagePaths.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    set('imagePath', newPaths[0] ?? null);
    set('imagePaths', newPaths);
    setPreviews(newPreviews);
  };

  const submit = () =>
    form.submit(async (input) => {
      await save.mutateAsync({ id: product?.id, input });
      toast(product ? 'Product updated' : 'Product created');
      onClose();
    });

  const canAddMore = values.imagePaths.length < MAX_IMAGES;

  return (
    <Modal
      title={product ? 'Edit product' : 'Add product'}
      icon="Package"
      width={640}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button busy={form.busy} icon="Check" disabled={form.busy || upload.isPending} onClick={submit}>
            {product ? 'Save changes' : 'Create product'}
          </Button>
        </>
      }
    >
      <FormGrid>
        <Field label="Product name" required wide error={errors.name}>
          <TextInput value={values.name} onChange={(value) => set('name', value)} />
        </Field>
        <Field
          label="Tally item"
          wide
          hint={product?.tallyName ? 'The stock item in Tally this product is. Orders are sent to Tally under this name.' : 'Created in Tally, under this name, when the first order for it is approved.'}
        >
          <TextInput value={product?.tallyName ?? ''} onChange={() => undefined} disabled placeholder="Not in Tally yet" />
        </Field>
        <Field label="Short number (ST)" required hint="Used inside the app only — not sent to Tally" error={errors.shortNo}>
          <TextInput value={values.shortNo} onChange={(value) => set('shortNo', value)} />
        </Field>
        <Field label="Sort no." hint="Written to Tally's Sort No. where that Tally has the field, and read back from there; the accountant's Part No. is left alone." error={errors.sortNo}>
          <TextInput value={values.sortNo} onChange={(value) => set('sortNo', value)} />
        </Field>
        <Field label="Under">
          <Select
            value={values.categoryId ?? ''}
            onChange={(value) => set('categoryId', value || null)}
            placeholder="Uncategorised"
            options={categories.map((category) => ({ value: category.id, label: category.name }))}
          />
        </Field>
        <Field label="Category" hint={categoryNames.length ? "The Tally stock category this item is filed under; add one on the Categories screen" : 'No categories yet — add one on the Categories screen'} error={errors.tallyCategory}>
          <Select
            value={values.tallyCategory}
            onChange={(value) => set('tallyCategory', value)}
            placeholder="Select category"
            options={categoryOptions.map((name) => ({ value: name, label: name }))}
          />
        </Field>
        <Field label="Wth (width)" hint="Written to Tally's Dimension where that Tally has the field, and read back from there." error={errors.wth}>
          <TextInput type="number" value={String(values.wth)} onChange={(value) => set('wth', Number(value))} />
        </Field>
        <Field label="Units">
          <Select value={values.unit} onChange={(value) => set('unit', value as ProductInput['unit'])} options={UNITS.map((unit) => ({ value: unit, label: unit }))} />
        </Field>
        <Field label={`Price (₹ per ${perUnit})`} required hint="Written to Tally as the item's rate, in the price level its own masters show; a rate changed in Tally comes back as this price." error={errors.price}>
          <TextInput type="number" value={String(values.price)} onChange={(value) => set('price', Number(value))} />
        </Field>
        <Field label="GST %" error={errors.gstRate}>
          <Select value={String(values.gstRate)} onChange={(value) => set('gstRate', Number(value))} options={GST_RATES.map((rate) => ({ value: String(rate), label: String(rate) }))} />
        </Field>
        <Field label="Batch" hint="Tally keeps the batch name; the app only says whether the item is batch-wise">
          <Toggle on={values.batchEnabled} label="Batch" caption={values.batchEnabled ? 'Yes' : 'No'} onChange={(on) => set('batchEnabled', on)} />
        </Field>
        <Field label="Stock quantity" hint="Physical closing balance fetched from Tally">
          <TextInput
            disabled
            value={product?.stockQty != null ? `${product.stockQty} ${unitName(product.unit)}` : `0 ${unitName(values.unit)}`}
            onChange={() => undefined}
          />
        </Field>
        <Field
          label="Stock benchmark"
          hint="Tally's Re-order Level: standard safety threshold. When stock is ≤ benchmark it becomes Low stock; 0 stock is Out of stock."
          error={errors.benchmark}
        >
          <TextInput type="number" value={String(values.benchmark)} onChange={(value) => set('benchmark', Number(value))} />
        </Field>
        <Field
          label="Stock status"
          hint={
            calculatedStatus != null
              ? `Tally calculated status: ${STOCK_LABELS[calculatedStatus]} (Closing stock: ${effectiveQty ?? 0} ${unitName(product?.unit ?? values.unit)} vs Benchmark: ${values.benchmark}). Editable with manual override.`
              : '0 is Out of stock, ≤ benchmark is Low stock, > benchmark is In stock.'
          }
        >
          <Select
            value={values.stockStatus}
            onChange={(value) => set('stockStatus', value as ProductInput['stockStatus'])}
            options={STOCK_STATUSES.map((status) => ({ value: status, label: STOCK_LABELS[status] }))}
          />
        </Field>
        {isOverridden && (
          <Callout icon="AlertTriangle" tone="pending">
            <strong>Warning: Manual stock status override.</strong> Tally closing stock is{' '}
            <strong>
              {product?.stockQty ?? 0} {unitName(product?.unit ?? values.unit)}
            </strong>{' '}
            against benchmark <strong>{values.benchmark}</strong> (calculated as <em>{STOCK_LABELS[calculatedStatus!]}</em>). Manually setting this to{' '}
            <em>{STOCK_LABELS[values.stockStatus]}</em> overrides the automated Tally calculation.
          </Callout>
        )}
        <Field label="Active">
          <Toggle
            on={values.active}
            label="Active"
            caption={values.active ? 'Visible to agents & customers' : 'Hidden from catalog'}
            onChange={(on) => set('active', on)}
          />
        </Field>
        <Field label="Description" wide error={errors.description}>
          <TextArea value={values.description} onChange={(value) => set('description', value)} rows={2} />
        </Field>

        {/* ── Multi-image gallery ──────────────────────────────────── */}
        <Field
          label={`Product images (${values.imagePaths.length} / ${MAX_IMAGES})`}
          wide
          hint="First image is shown on the catalog. You can add up to 5 images."
          error={errors.imagePath ?? errors.form}
        >
          <Grid min={190} gap={16}>
            {values.imagePaths.map((imgPath, index) => (
              <Stack key={imgPath || `img-slot-${index}`} gap={8}>
                <ProductImage height={110} src={previews[index] ?? null} alt={`Image ${index + 1}`} />
                <Inline gap={4} justify="center">
                  <FileButton
                    accept={IMAGE_TYPES.join(',')}
                    variant="outline"
                    size="sm"
                    icon="Upload"
                    disabled={upload.isPending}
                    onFile={pickImage(index)}
                  >
                    Replace
                  </FileButton>
                  <Button size="sm" variant="destructive" icon="Trash2" onClick={() => removeImage(index)}>
                    Remove
                  </Button>
                </Inline>
              </Stack>
            ))}

            {canAddMore && (
              <Stack gap={8}>
                <ProductImage height={110} src={null} alt="Add image" />
                <Inline gap={4} justify="center">
                  <FileButton
                    accept={IMAGE_TYPES.join(',')}
                    variant="outline"
                    size="sm"
                    icon="Plus"
                    disabled={upload.isPending}
                    onFile={pickImage(values.imagePaths.length)}
                  >
                    {upload.isPending ? 'Uploading…' : 'Add image'}
                  </FileButton>
                </Inline>
              </Stack>
            )}
          </Grid>
        </Field>
      </FormGrid>
    </Modal>
  );
}
