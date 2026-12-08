'use client';

import { useState } from 'react';

// List filters outlive a visit to a detail page, as the prototype keeps its lists mounted; a new sign-in starts afresh.
const kept = new Map<string, unknown>();

export const clearListState = () => kept.clear();

export function useListState<T>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => (kept.has(key) ? (kept.get(key) as T) : initial));
  const set = (next: T) => {
    kept.set(key, next);
    setValue(next);
  };
  return [value, set];
}
