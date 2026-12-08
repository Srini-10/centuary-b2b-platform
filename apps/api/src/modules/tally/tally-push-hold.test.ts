import { afterEach, describe, expect, it } from 'vitest';
import { TallyPushService } from './tally-push.service.js';

describe('TallyPushService production emergency hold', () => {
  const prevVercel = process.env.VERCEL;
  const prevEnabled = process.env.TALLY_PUSH_ENABLED;

  afterEach(() => {
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
    if (prevEnabled === undefined) delete process.env.TALLY_PUSH_ENABLED;
    else process.env.TALLY_PUSH_ENABLED = prevEnabled;
  });

  it('returns empty items from pick() and claimOutbox() on Vercel unless TALLY_PUSH_ENABLED=true', async () => {
    process.env.VERCEL = '1';
    delete process.env.TALLY_PUSH_ENABLED;

    let dbCalled = false;
    const fakeDb = {
      select: () => { dbCalled = true; throw new Error('DB should not be queried while held'); },
      execute: () => { dbCalled = true; throw new Error('DB should not be queried while held'); },
    };
    const svc = new TallyPushService(fakeDb as never, {} as never, {} as never, {} as never);

    expect(await svc.pick('run-1', 10)).toEqual({ items: [] });
    expect(await svc.claimOutbox('conn-1', '00000000-0000-0000-0000-000000000001', 10)).toEqual({ items: [] });
    expect(dbCalled).toBe(false);
  });
});
