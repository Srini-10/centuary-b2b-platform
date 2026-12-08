import { describe, expect, it } from 'vitest';
import { clearListState } from '../src/lib/list-state';

describe('Admin List State Cache', () => {
  it('allows clearing list state on company switch or sign out', () => {
    expect(() => clearListState()).not.toThrow();
  });
});

