import { describe, expect, it } from 'vitest';
import { assertLocalDatabase } from './local-db-guard.mjs';

describe('assertLocalDatabase', () => {
  it('allows localhost, 127.0.0.1, and ::1', () => {
    expect(() => assertLocalDatabase('postgresql://postgres:postgres@127.0.0.1:54322/cpm_branch_test')).not.toThrow();
    expect(() => assertLocalDatabase('postgresql://postgres:postgres@localhost:54322/postgres')).not.toThrow();
    expect(() => assertLocalDatabase('postgresql://postgres:postgres@[::1]:54322/postgres')).not.toThrow();
  });

  it('refuses supabase hosts, remote hosts, and missing/invalid URLs', () => {
    expect(() => assertLocalDatabase(undefined)).toThrow('SAFETY REFUSAL');
    expect(() => assertLocalDatabase('')).toThrow('SAFETY REFUSAL');
    expect(() => assertLocalDatabase('not-a-url')).toThrow('SAFETY REFUSAL');
    expect(() => assertLocalDatabase('postgresql://postgres:pass@db.proj.supabase.co:5432/postgres')).toThrow('SAFETY REFUSAL');
    expect(() => assertLocalDatabase('postgresql://postgres:pass@aws-0-ap-south-1.pooler.supabase.com:6543/postgres')).toThrow('SAFETY REFUSAL');
    expect(() => assertLocalDatabase('postgresql://postgres:pass@supabase.localhost:5432/postgres')).toThrow('SAFETY REFUSAL');
    expect(() => assertLocalDatabase('postgresql://postgres:pass@10.0.1.5:5432/prod')).toThrow('SAFETY REFUSAL');
  });
});
