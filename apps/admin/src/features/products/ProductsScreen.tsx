'use client';

import type { Product } from '@cz/contracts';
import { INR, unitAbbr } from '@cz/domain';
import {
  Badge,
  Button,
  type DataColumn,
  DataTable,
  EmptyState,
  Figure,
  IconButton,
  Inline,
  RowActions,
  SearchBar,
  Select,
  Spacer,
  Stack,
  TableTitle,
  Toggle,
  useConfirm,
  useToast,
  SkeletonTable,
} from '@cz/ui';
import { useState } from 'react';
import { useSession } from '@/lib/session-context';
import { useDebounced } from '@/lib/use-debounced';
import { useCategoryList } from '../categories/queries';
import { LoadState } from '../shell/LoadState';
import { ProductDialog, STOCK_LABELS } from './ProductDialog';
import { useDeleteProduct, useProducts, useSetProductActive } from './queries';

const STOCK_TONES = { in: 'ok', low: 'warn', out: 'err' } as const;

const renderProductCell = (p: Product) => (
  <TableTitle title={p.name} sub={p.batchEnabled && p.batch ? `${p.shortNo} · Batch ${p.batch}` : p.shortNo} />
);

const renderPriceCell = (p: Product) => (
  <Figure weight="semi">
    {INR(p.price)}/{unitAbbr(p.unit)}
  </Figure>
);

const renderBenchmarkCell = (p: Product) => <Figure>{p.benchmark}</Figure>;

const renderStockQtyCell = (p: Product) => (
  <Figure weight="semi">{p.stockQty != null ? `${p.stockQty} ${unitAbbr(p.unit)}` : `0 ${unitAbbr(p.unit)}`}</Figure>
);

const renderStockCell = (p: Product) => {
  if (!p.stockStatus) return null;
  return (
    <Badge tone={STOCK_TONES[p.stockStatus]}>
      {STOCK_LABELS[p.stockStatus]}
    </Badge>
  );
};

function ActiveCell({
  product,
  editable,
  onToggle,
}: Readonly<{ product: Product; editable: boolean; onToggle: (p: Product) => void }>) {
  return (
    <Toggle
      on={product.active}
      label={product.active ? `Deactivate ${product.name}` : `Activate ${product.name}`}
      disabled={!editable}
      onChange={() => onToggle(product)}
    />
  );
}

function ProductRowActions({
  product,
  onEdit,
  onDelete,
}: Readonly<{ product: Product; onEdit: (p: Product) => void; onDelete: (p: Product) => void }>) {
  return (
    <RowActions>
      <IconButton name="Pencil" title="Edit product" onClick={() => onEdit(product)} />
      <IconButton name="Trash2" tone="danger" title="Delete product" onClick={() => onDelete(product)} />
    </RowActions>
  );
}

function buildProductColumns(
  role: string | undefined,
  categoryName: Map<string, string>,
  editable: boolean,
  onToggle: (p: Product) => void,
  onEdit: (p: Product) => void,
  onDelete: (p: Product) => void,
): DataColumn<Product>[] {
  return [
    { header: 'Product', cell: renderProductCell },
    { header: 'Under', cell: (p) => (p.categoryId ? categoryName.get(p.categoryId) : 'Uncategorised') },
    { header: 'Wth', cell: (p) => p.wth },
    { header: 'Units', cell: (p) => p.unit },
    { header: 'Price', right: true, cell: renderPriceCell },
    { header: 'GST', right: true, cell: (p) => `${p.gstRate}%` },
    ...(role === 'admin'
      ? [
          { header: 'Stock qty', right: true, cell: renderStockQtyCell },
          { header: 'Benchmark', right: true, cell: renderBenchmarkCell },
          { header: 'Stock status', cell: renderStockCell },
        ]
      : [
          { header: 'Stock qty', right: true, cell: renderStockQtyCell },
          { header: 'Benchmark', right: true, cell: renderBenchmarkCell },
        ]),
    {
      header: 'Active',
      cell: (p) => <ActiveCell product={p} editable={editable} onToggle={onToggle} />,
    },
    {
      header: '',
      cell: (p) => (editable ? <ProductRowActions product={p} onEdit={onEdit} onDelete={onDelete} /> : null),
    },
  ];
}

export function ProductsScreen() {
  const { can, role } = useSession();
  const editable = can('manageMasters');
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [stock, setStock] = useState('');
  const [active, setActive] = useState('');
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const search = useDebounced(q);
  const products = useProducts({
    q: search || undefined,
    categoryId: categoryId || undefined,
    stock: (stock || undefined) as Product['stockStatus'],
    active: (active || undefined) as 'active' | 'inactive' | undefined,
  });
  const categoryList = useCategoryList();
  const categories = categoryList.data?.items ?? [];
  const categoryName = new Map(categories.map((category) => [category.id, category.name]));
  const toggle = useSetProductActive();
  const remove = useDeleteProduct();

  const clear = () => {
    setQ('');
    setCategoryId('');
    setStock('');
    setActive('');
  };

  const askDelete = (product: Product) =>
    confirm({
      title: 'Delete product?',
      danger: true,
      confirmLabel: 'Delete product',
      body: `${product.name} (${product.shortNo}) will be removed from the catalog. Existing orders keep their line items.`,
      onConfirm: () => remove.mutate(product.id, { onSuccess: () => toast('Product deleted'), onError: (error) => toast(error.message, 'err') }),
    });

  const handleToggle = (p: Product) =>
    toggle.mutate(
      { id: p.id, active: !p.active },
      {
        onSuccess: () => toast(p.active ? 'Product deactivated' : 'Product activated'),
        onError: (error) => toast(error.message, 'err'),
      },
    );

  const columns = buildProductColumns(role, categoryName, editable, handleToggle, setEditing, askDelete);

  return (
    <Stack gap={12}>
      <Inline gap={9}>
        <SearchBar value={q} onChange={setQ} placeholder="Search name or short no." width={250} />
        <Select
          value={categoryId}
          onChange={setCategoryId}
          placeholder="All under groups"
          width={180}
          options={[
            ...categories.map((category) => ({ value: category.id, label: category.name })),
            ...(categoryList.data?.uncategorised ? [{ value: 'none', label: 'Uncategorised' }] : []),
          ]}
        />
        <Select
          value={stock}
          onChange={setStock}
          placeholder="Any stock status"
          width={178}
          options={[
            { value: 'in', label: 'In stock' },
            { value: 'low', label: 'Low stock' },
            { value: 'out', label: 'Out of stock' },
          ]}
        />
        <Select
          value={active}
          onChange={setActive}
          placeholder="Active & inactive"
          width={178}
          options={[
            { value: 'active', label: 'Active only' },
            { value: 'inactive', label: 'Inactive only' },
          ]}
        />
        <Spacer />
        {editable ? (
          <Button icon="Plus" onClick={() => setEditing('new')}>
            Add product
          </Button>
        ) : (
          <Badge tone="mute" icon="Lock">
            View only
          </Badge>
        )}
      </Inline>
      <LoadState query={products} loading={<SkeletonTable rows={8} cols={7} />}>
        {(page) => (
          <DataTable
            minWidth={860}
            columns={columns}
            rows={page.items}
            rowKey={(p) => p.id}
            empty={
              <EmptyState
                icon="Package"
                title="No products match"
                body="Try clearing the search or filters."
                action={
                  <Button variant="outline" size="sm" onClick={clear}>
                    Clear filters
                  </Button>
                }
              />
            }
          />
        )}
      </LoadState>
      {editing && editable && <ProductDialog product={editing === 'new' ? null : editing} categories={categories} onClose={() => setEditing(null)} />}
    </Stack>
  );
}
