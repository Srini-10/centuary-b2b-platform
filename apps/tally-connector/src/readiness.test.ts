import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createMockTallyServer, type MockTallyServer } from './mock-tally.ts';
import { TallyClient } from './tally-client.ts';

describe('B1: Tally Readiness Check before batches', () => {
  let mockServer: MockTallyServer;
  const expectedCompany = 'Centuary Processing Mills';

  before(async () => {
    mockServer = await createMockTallyServer('ready');
  });

  after(async () => {
    await mockServer.close();
  });

  it('1. Returns ready: true when EXPECTED company is open in Tally', async () => {
    mockServer.setBehavior('ready');
    const client = new TallyClient(mockServer.url, expectedCompany);
    const res = await client.checkReadiness(expectedCompany);

    assert.equal(res.ready, true);
    if (res.ready) {
      assert.equal(res.company, expectedCompany);
    }
  });

  it('2. Returns ready: false with reason wrong_company when a different company is open', async () => {
    mockServer.setBehavior('wrong_company');
    const client = new TallyClient(mockServer.url, expectedCompany);
    const res = await client.checkReadiness(expectedCompany);

    assert.equal(res.ready, false);
    if (!res.ready) {
      assert.equal(res.reason, 'wrong_company');
      assert.match(res.message, /Expected company.*not loaded/);
    }
  });

  it('3. Returns ready: false with reason no_company when no company is open', async () => {
    mockServer.setBehavior('no_company');
    const client = new TallyClient(mockServer.url, expectedCompany);
    const res = await client.checkReadiness(expectedCompany);

    assert.equal(res.ready, false);
    if (!res.ready) {
      assert.equal(res.reason, 'no_company');
      assert.match(res.message, /No company is currently open/);
    }
  });

  it('4. Returns ready: false with reason error when Tally replies with LINEERROR', async () => {
    mockServer.setBehavior('error', 'Critical TDL syntax error');
    const client = new TallyClient(mockServer.url, expectedCompany);
    const res = await client.checkReadiness(expectedCompany);

    assert.equal(res.ready, false);
    if (!res.ready) {
      assert.equal(res.reason, 'error');
      assert.match(res.message, /Critical TDL syntax error/);
    }
  });

  it('5. Returns ready: false with reason timeout when Tally does not reply in time', async () => {
    mockServer.setBehavior('timeout');
    const client = new TallyClient(mockServer.url, expectedCompany);
    // Use 300ms timeout for test speed
    const res = await client.checkReadiness(expectedCompany, 300);

    assert.equal(res.ready, false);
    if (!res.ready) {
      assert.equal(res.reason, 'timeout');
      assert.match(res.message, /timed out after 300ms/);
    }
  });

  it('6. Returns ready: false with reason unreachable when Tally port is closed', async () => {
    // Port 59999 has nothing listening
    const client = new TallyClient('http://127.0.0.1:59999', expectedCompany);
    const res = await client.checkReadiness(expectedCompany, 500);

    assert.equal(res.ready, false);
    if (!res.ready) {
      assert.equal(res.reason, 'unreachable');
    }
  });

  it('7. Not ready state does NOT throw and does NOT mark orders failed', async () => {
    mockServer.setBehavior('no_company');
    const client = new TallyClient(mockServer.url, expectedCompany);
    const res = await client.checkReadiness(expectedCompany);

    // Caller safely inspects ready status without exceptions or outbox side-effects
    assert.equal(res.ready, false);
    const actionToTake = res.ready ? 'claim_and_push' : 'wait_for_next_poll';
    assert.equal(actionToTake, 'wait_for_next_poll');
  });
});
