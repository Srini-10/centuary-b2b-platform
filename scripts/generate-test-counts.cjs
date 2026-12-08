const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execSync } = require('node:child_process');

async function run() {
  console.log('Generating JSON test reports...');
  const root = path.join(__dirname, '..');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cz-test-reports-'));
  const domainOut = path.join(tmpDir, 'domain-tests.json');
  const apiOut = path.join(tmpDir, 'api-tests.json');

  // 1. @cz/domain
  console.log('Running @cz/domain vitest...');
  try {
    execSync(`pnpm --filter @cz/domain exec vitest run --reporter=json --outputFile=${JSON.stringify(domainOut)}`, { cwd: root, stdio: 'pipe' });
  } catch {
    // If some tests fail, json is still produced
  }

  // 2. @cz/api
  console.log('Running @cz/api vitest...');
  try {
    execSync(`pnpm --filter @cz/api exec vitest run --reporter=json --outputFile=${JSON.stringify(apiOut)}`, { cwd: root, stdio: 'pipe' });
  } catch {
    // Expected baseline failures
  }

  // 3. apps/tally-connector
  console.log('Running apps/tally-connector node:test...');
  let connectorTap = '';
  try {
    connectorTap = execSync(`node --test --test-reporter=tap src/*.test.ts`, {
      cwd: path.join(root, 'apps', 'tally-connector'),
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'ignore'],
    });
  } catch (err) {
    connectorTap = err.stdout || '';
  }

  const out = [
    '================================================================',
    'PARSED TEST REPORT COUNTS GENERATED FROM JSON/TAP TOOLS',
    '================================================================\n',
  ];

  // Parse @cz/domain
  if (fs.existsSync(domainOut)) {
    const domainData = JSON.parse(fs.readFileSync(domainOut, 'utf8'));
    out.push(
      '### 1. Package: @cz/domain',
      '| Test File | Passed | Failed | Skipped | Total | Duration (ms) |',
      '|---|---|---|---|---|---|',
    );
    let totalPass = 0, totalFail = 0, totalSkip = 0, totalCount = 0;
    for (const file of domainData.testResults) {
      const name = path.basename(file.name);
      const pass = file.assertionResults.filter(a => a.status === 'passed').length;
      const fail = file.assertionResults.filter(a => a.status === 'failed').length;
      const skip = file.assertionResults.filter(a => a.status === 'skipped' || a.status === 'pending').length;
      const tot = file.assertionResults.length;
      const dur = Math.round(file.endTime - file.startTime);
      totalPass += pass; totalFail += fail; totalSkip += skip; totalCount += tot;
      out.push(`| ${name} | ${pass} | ${fail} | ${skip} | ${tot} | ${dur} |`);
    }
    out.push(`| **TOTAL** | **${totalPass}** | **${totalFail}** | **${totalSkip}** | **${totalCount}** | - |\n`);
  }

  // Parse @cz/api
  if (fs.existsSync(apiOut)) {
    const apiData = JSON.parse(fs.readFileSync(apiOut, 'utf8'));
    out.push(
      '### 2. Package: @cz/api',
      '| Test File | Passed | Failed | Skipped | Total | Duration (ms) |',
      '|---|---|---|---|---|---|',
    );
    let totalPass = 0, totalFail = 0, totalSkip = 0, totalCount = 0;
    for (const file of apiData.testResults) {
      const name = path.relative(path.join(root, 'apps', 'api'), file.name);
      const pass = file.assertionResults.filter(a => a.status === 'passed').length;
      const fail = file.assertionResults.filter(a => a.status === 'failed').length;
      const skip = file.assertionResults.filter(a => a.status === 'skipped' || a.status === 'pending').length;
      const tot = file.assertionResults.length;
      const dur = Math.round(file.endTime - file.startTime);
      totalPass += pass; totalFail += fail; totalSkip += skip; totalCount += tot;
      out.push(`| ${name} | ${pass} | ${fail} | ${skip} | ${tot} | ${dur} |`);
    }
    out.push(`| **TOTAL** | **${totalPass}** | **${totalFail}** | **${totalSkip}** | **${totalCount}** | - |\n`);
  }

  // Parse tally-connector tap
  out.push(
    '### 3. Application: apps/tally-connector (node:test)',
    '| Test File | Passed | Failed | Total |',
    '|---|---|---|---|',
  );

  // Count tests per file in tally-connector
  const connectorTestFiles = fs.readdirSync(path.join(root, 'apps', 'tally-connector', 'src')).filter(f => f.endsWith('.test.ts'));
  let connTotalPass = 0, connTotalFail = 0, connTotal = 0;
  for (const tf of connectorTestFiles) {
    try {
      const tapOut = execSync(`node --test --test-reporter=tap src/${tf}`, {
        cwd: path.join(root, 'apps', 'tally-connector'),
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'ignore'],
      });
      const passCount = (tapOut.match(/^ok /gm) || []).length;
      const notOkCount = (tapOut.match(/^not ok /gm) || []).length;
      connTotalPass += passCount;
      connTotalFail += notOkCount;
      connTotal += (passCount + notOkCount);
      out.push(`| src/${tf} | ${passCount} | ${notOkCount} | ${passCount + notOkCount} |`);
    } catch (err) {
      const tapOut = err.stdout || '';
      const passCount = (tapOut.match(/^ok /gm) || []).length;
      const notOkCount = (tapOut.match(/^not ok /gm) || []).length;
      connTotalPass += passCount;
      connTotalFail += notOkCount;
      connTotal += (passCount + notOkCount);
      out.push(`| src/${tf} | ${passCount} | ${notOkCount} | ${passCount + notOkCount} |`);
    }
  }
  out.push(`| **TOTAL** | **${connTotalPass}** | **${connTotalFail}** | **${connTotal}** |`);

  const report = out.join('\n');
  console.log(report);
  fs.writeFileSync(path.join(root, 'docs', 'offline-sync', 'evidence', '02f-test-counts.txt'), report);
}

run().catch(console.error);
