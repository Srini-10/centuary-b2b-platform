import type { Metadata } from 'next';
import { DesignSystemScreen } from '@/features/design-system/DesignSystemScreen';

export const metadata: Metadata = { title: 'Design System · Centuary' };

export default function DesignSystemPage() {
  return <DesignSystemScreen />;
}
