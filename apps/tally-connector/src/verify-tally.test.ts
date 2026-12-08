import assert from 'node:assert/strict';
import { existsSync, readFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { describe, it, after } from 'node:test';
import { createMockTallyServer } from './mock-tally.ts';
import { runVerifyTally } from './verify-tally.ts';

describe('B7: verify-tally CLI mode', () => {
  const jsonReportPath = resolve(tmpdir(), 'test-verify-report.json');
  const txtReportPath = resolve(tmpdir(), 'test-verify-report.txt');

  const cleanupReports = () => {
    if (existsSync(jsonReportPath)) unlinkSync(jsonReportPath);
    if (existsSync(txtReportPath)) unlinkSync(txtReportPath);
  };

  after(cleanupReports);

  it('Safety Guard 1: Refuses to run if config does not have verifyMode: true', async () => {
    await assert.rejects(
      async () => {
        await runVerifyTally({
          tallyUrl: 'http://localhost:9000',
          testCompanyName: 'Centuary Test Company',
          verifyMode: false,
        } as any);
      },
      /config must have "verifyMode": true/,
    );
  });

  it('Safety Guard 2: Refuses to run if open company in Tally does NOT match testCompanyName', async () => {
    const mockTally = await createMockTallyServer('wrong_company');

    const report = await runVerifyTally(
      {
        tallyUrl: mockTally.url,
        testCompanyName: 'Centuary Test Mill Ltd',
        verifyMode: true,
      } as any,
      { reportPath: jsonReportPath },
    );
    await mockTally.close();
    cleanupReports();

    assert.equal(report.passed, false);
    const guardItem = report.items.find((i) => i.name === 'Test Company Guard');
    assert.ok(guardItem);
    assert.equal(guardItem.passed, false);
    assert.match(guardItem.details, /SAFETY REFUSAL/);
  });

  it('Read-only verification: passes all read checks and lookup timing without touching data', async () => {
    cleanupReports();
    const mockTally = await createMockTallyServer('ready');

    const report = await runVerifyTally(
      {
        tallyUrl: mockTally.url,
        testCompanyName: 'Centuary Processing Mills',
        verifyMode: true,
        ledgers: {
          sales: 'Domestic Sales',
          cgst: 'Output CGST A/C',
          sgst: 'Output SGST A/C',
          igst: 'IGST Output A/C',
        },
      } as any,
      { write: false, reportPath: jsonReportPath },
    );
    await mockTally.close();

    assert.equal(report.writeMode, false);
    assert.ok(report.items.some((i) => i.name === 'Tally Prime HTTP Connectivity' && i.passed));
    assert.ok(report.items.some((i) => i.name === 'Test Company Guard' && i.passed));
    assert.ok(report.items.some((i) => i.name === 'Targeted Single-Voucher Lookup Speed' && i.passed));

    // Verify files were generated
    assert.ok(existsSync(jsonReportPath));
    assert.ok(existsSync(txtReportPath));
    const txtContent = readFileSync(txtReportPath, 'utf8');
    assert.match(txtContent, /PRE-FLIGHT VERIFICATION REPORT/);
    assert.match(txtContent, /READ-ONLY/);

    cleanupReports();
  });

  it('Write verification (--write): runs create, duplicate check, alter, lookup, and cancel', async () => {
    cleanupReports();
    const mockTally = await createMockTallyServer('ready');

    // Add behavior toggle so second call to importXml returns duplicate
    let importCount = 0;
    const originalPost = mockTally.storeVoucher.bind(mockTally);

    const report = await runVerifyTally(
      {
        tallyUrl: mockTally.url,
        testCompanyName: 'Centuary Processing Mills',
        verifyMode: true,
        testParty: 'Acme Cottons',
        testItem: 'Premium Poplin',
      } as any,
      { write: true, reportPath: jsonReportPath },
    );
    await mockTally.close();

    assert.equal(report.writeMode, true);
    assert.ok(report.items.some((i) => i.name === 'Write Test 1: Create Test Order'));
    assert.ok(report.items.some((i) => i.name === 'Write Test 2: Duplicate Voucher Rejection Check'));
    assert.ok(report.items.some((i) => i.name === 'Write Test 3: Alter Existing Voucher'));
    assert.ok(report.items.some((i) => i.name === 'Write Test 4: Targeted Lookup by Number & GUID'));
    assert.ok(report.items.some((i) => i.name === 'Write Test 5: Cancel Voucher'));

    // Check report output
    assert.ok(existsSync(jsonReportPath));
    assert.ok(existsSync(txtReportPath));
    const txtContent = readFileSync(txtReportPath, 'utf8');
    assert.match(txtContent, /READ \+ WRITE \(--write\)/);

    cleanupReports();
  });
});
