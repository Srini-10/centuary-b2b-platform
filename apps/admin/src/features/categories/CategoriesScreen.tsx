'use client';

import type { Category, StockCategory } from '@cz/contracts';
import { Badge, Button, CategoryCard, Grid, IconButton, Inline, SectionTitle, SkeletonGrid, Stack, Text, useConfirm, useToast } from '@cz/ui';
import { useState } from 'react';
import { useSession } from '@/lib/session-context';
import { LoadState } from '../shell/LoadState';
import { CategoryDialog } from './CategoryDialog';
import { StockCategoryDialog } from './StockCategoryDialog';
import { useCategories, useDeleteCategory, useDeleteStockCategory, useStockCategories } from './queries';

export function CategoriesScreen() {
  const { can } = useSession();
  const editable = can('manageMasters');
  const toast = useToast();
  const confirm = useConfirm();
  const stockCategories = useStockCategories();
  const categories = useCategories();
  const remove = useDeleteCategory();
  const removeStock = useDeleteStockCategory();
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [editingStock, setEditingStock] = useState<StockCategory | 'new' | null>(null);

  const askDelete = (category: Category) => {
    if (category.productCount > 0) return toast(`Move its ${category.productCount} products to another under group first`, 'err');
    confirm({
      title: 'Delete under group?',
      danger: true,
      confirmLabel: 'Delete group',
      body: `"${category.name}" will be removed.`,
      onConfirm: () => remove.mutate(category.id, { onSuccess: () => toast('Group deleted'), onError: (error) => toast(error.message, 'err') }),
    });
  };

  const askDeleteStock = (category: StockCategory) => {
    if (category.productCount > 0) return toast(`Move its ${category.productCount} products to another category first`, 'err');
    confirm({
      title: 'Delete category?',
      danger: true,
      confirmLabel: 'Delete category',
      body: `"${category.name}" will be removed here and in Tally.`,
      onConfirm: () => removeStock.mutate(category.id, { onSuccess: () => toast('Category deleted'), onError: (error) => toast(error.message, 'err') }),
    });
  };

  return (
    <Stack gap={12}>
      <SectionTitle
        right={
          editable ? (
            <Button size="sm" icon="Plus" onClick={() => setEditingStock('new')}>
              Add category
            </Button>
          ) : (
            <Badge tone="mute" icon="Lock">
              View only
            </Badge>
          )
        }
      >
        Categories in Tally
      </SectionTitle>
      <Text size={11.5} tone="soft" block>
        The Category on a Tally stock item, kept as its own master. A name added or renamed here reaches Tally on its next sync, and a name changed in Tally changes here and on every product filed under it.
      </Text>
      <LoadState query={stockCategories} loading={<SkeletonGrid count={6} lines={2} min={220} />}>
        {(items) =>
          items.length ? (
            <Grid min={300} fill stretch>
              {items.map((category) => (
                <CategoryCard
                  key={category.id}
                  name={category.name}
                  description=""
                  productCount={category.productCount}
                  actions={
                    editable && (
                      <>
                        <IconButton name="Pencil" title="Rename category" onClick={() => setEditingStock(category)} />
                        <IconButton name="Trash2" tone="danger" title="Delete category" onClick={() => askDeleteStock(category)} />
                      </>
                    )
                  }
                />
              ))}
            </Grid>
          ) : (
            <Inline>
              <Badge tone="mute">No categories in Tally yet — they arrive with the next sync, or add one here.</Badge>
            </Inline>
          )
        }
      </LoadState>
      <SectionTitle
        right={
          editable ? (
            <Button size="sm" icon="Plus" onClick={() => setEditing('new')}>
              Add under group
            </Button>
          ) : (
            <Badge tone="mute" icon="Lock">
              View only
            </Badge>
          )
        }
      >
        Under groups in Tally
      </SectionTitle>
      <Text size={11.5} tone="soft" block>
        The group a stock item sits under in Tally — what the product form calls Under. These are the ones the platform keeps and can create in Tally.
      </Text>
      <LoadState query={categories} loading={<SkeletonGrid count={6} lines={2} min={220} />}>
        {(items) => (
          <Grid min={300} fill stretch>
            {items.map((category) => (
              <CategoryCard
                key={category.id}
                name={category.name}
                description={category.description}
                productCount={category.productCount}
                actions={
                  editable && (
                    <>
                      <IconButton name="Pencil" title="Edit under group" onClick={() => setEditing(category)} />
                      <IconButton name="Trash2" tone="danger" title="Delete under group" onClick={() => askDelete(category)} />
                    </>
                  )
                }
              />
            ))}
          </Grid>
        )}
      </LoadState>
      {editing && <CategoryDialog category={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {editingStock && <StockCategoryDialog category={editingStock === 'new' ? null : editingStock} onClose={() => setEditingStock(null)} />}
    </Stack>
  );
}
