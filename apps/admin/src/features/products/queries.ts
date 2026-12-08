'use client';

import type { ImageUpload, Product, ProductInput, ProductPage, ProductQuery, ProductTallyLists } from '@cz/contracts';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { api, searchParams, uploadFile } from '@/lib/api-client';
import { useSync } from '@/lib/sync';

type Filters = Partial<Omit<ProductQuery, 'offset' | 'limit'>>;

export const useProducts = (filters: Filters) =>
  useQuery({
    queryKey: ['products', filters],
    queryFn: () => api.get<ProductPage>(`/v1/products${searchParams({ ...filters, limit: 500 })}`),
    placeholderData: keepPreviousData,
  });

// The stock categories Tally holds for the company, for the form's Category dropdown.
export const useProductTallyLists = () => useQuery({ queryKey: ['products', 'tally-lists'], queryFn: () => api.get<ProductTallyLists>('/v1/products/tally-lists'), staleTime: 60_000 });

export function useSaveProduct() {
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: ProductInput }) => (id ? api.put<Product>(`/v1/products/${id}`, input) : api.post<Product>('/v1/products', input)),
    onSuccess: () => sync('catalog'),
  });
}

export function useSetProductActive() {
  const sync = useSync();
  return useMutation({ mutationFn: ({ id, active }: { id: string; active: boolean }) => api.put<Product>(`/v1/products/${id}/active`, { active }), onSuccess: () => sync('catalog') });
}

export function useSetProductCategory() {
  const sync = useSync();
  return useMutation({
    mutationFn: ({ id, categoryId }: { id: string; categoryId: string | null }) => api.put<Product>(`/v1/products/${id}/category`, { categoryId }),
    onSuccess: () => sync('catalog'),
  });
}

export function useDeleteProduct() {
  const sync = useSync();
  return useMutation({ mutationFn: (id: string) => api.delete(`/v1/products/${id}`), onSuccess: () => sync('catalog') });
}

// The file goes straight to storage; the product form then saves the returned path.
export function useUploadProductImage() {
  return useMutation({
    mutationFn: async (file: File) => {
      const upload = await api.post<ImageUpload>('/v1/products/image-uploads', { contentType: file.type, size: file.size });
      await uploadFile(upload.uploadUrl, file);
      return upload;
    },
  });
}
