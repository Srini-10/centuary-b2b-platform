'use client';

import type { Dashboard } from '@cz/contracts';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

export const useDashboard = () => useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<Dashboard>('/v1/dashboard') });
