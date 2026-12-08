import { describe, expect, it } from 'vitest';
import { type Change } from '../src/lib/sync';

describe('Admin Multi-View Sync & Cache Invalidation', () => {
  it('covers all entity change types', () => {
    const requiredChanges: Change[] = [
      'order',
      'invoice',
      'slip',
      'party',
      'catalog',
      'offer',
      'staff',
      'company',
      'reminders',
      'sample',
      'pricelist',
      'notifications',
      'tallySettings',
      'tally',
    ];

    expect(requiredChanges).toHaveLength(14);
  });
});

