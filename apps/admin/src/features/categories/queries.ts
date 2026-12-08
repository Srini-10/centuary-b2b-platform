'use client';

import type { Category, CategoryInput, CategoryList, StockCategory, StockCategoryInput, StockCategoryList } from '@cz/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { useSync } from '@/lib/sync';

export const useCategoryList = () => useQuery({ queryKey: ['categories'], queryFn: () => api.get<CategoryList>('/v1/categories') });

export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: () => api.get<CategoryList>('/v1/categories'), select: (data) => data.items });

// Tally's own stock categories: read from its books, and a name added or renamed here is written into Tally by the connector.
export const useStockCategories = () => useQuery({ queryKey: ['stock-categories'], queryFn: () => api.get<StockCategoryList>('/v1/stock-categories'), select: (data) => data.items });

export function useSaveStockCategory() {
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: StockCategoryInput }) =>
      id ? api.put<StockCategory>(`/v1/stock-categories/${id}`, input) : api.post<StockCategory>('/v1/stock-categories', input),
    onSuccess: () => sync('catalog'),
  });
}

export function useDeleteStockCategory() {
  const sync = useSync();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/v1/stock-categories/${id}`),
    onSuccess: () => sync('catalog'),
  });
}

// A category's name shows on its products, and in the order form and dashboard through them.
export function useSaveCategory() {
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: CategoryInput }) => (id ? api.put<Category>(`/v1/categories/${id}`, input) : api.post<Category>('/v1/categories', input)),
    onSuccess: () => sync('catalog'),
  });
}

export function useDeleteCategory() {
  const sync = useSync();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/v1/categories/${id}`),
    onSuccess: () => sync('catalog'),
  });
}
