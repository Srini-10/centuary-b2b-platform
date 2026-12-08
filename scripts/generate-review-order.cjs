#!/usr/bin/env node
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const diffNumstatRaw = execFileSync('/usr/bin/git', ['--no-pager', 'diff', '--numstat', 'origin/main...HEAD'], { encoding: 'utf8' });
const lines = diffNumstatRaw.trim().split('\n');

const groups = {
  migrations: [],
  apiSource: [],
  apiTests: [],
  connectorSource: [],
  connectorTests: [],
  docsAndScripts: [],
  other: [],
};

let totalInsertions = 0;
let totalDeletions = 0;
let totalFiles = 0;

for (const line of lines) {
  if (!line.trim()) continue;
  const [insStr, delStr, file] = line.split('\t');
  if (!file) continue;

  // Exclude raw evidence logs and deliverables from line counts and review breakdown
  const isEvidence =
    ((file.startsWith('docs/offline-sync/evidence/') || file.startsWith('docs/offline-sync/final/')) &&
      (file.endsWith('.txt') || file.endsWith('.json'))) ||
    file.includes('deliverable/');

  if (isEvidence) continue;

  const ins = Number.parseInt(insStr, 10) || 0;
  const del = Number.parseInt(delStr, 10) || 0;
  totalInsertions += ins;
  totalDeletions += del;
  totalFiles++;

  const stat = `+${ins}, -${del}`;
  const entry = { file, stat };

  if (file.startsWith('supabase/migrations') || file.startsWith('supabase/down_migrations')) {
    groups.migrations.push(entry);
  } else if (file.startsWith('apps/api/test') || file.includes('.test.ts') || file.includes('.e2e-spec.ts')) {
    if (file.startsWith('apps/tally-connector')) {
      groups.connectorTests.push(entry);
    } else {
      groups.apiTests.push(entry);
    }
  } else if (file.startsWith('apps/api/src')) {
    groups.apiSource.push(entry);
  } else if (file.startsWith('apps/tally-connector/src') || file.startsWith('apps/tally-connector/config')) {
    groups.connectorSource.push(entry);
  } else if (file.startsWith('docs/') || file.startsWith('scripts/')) {
    groups.docsAndScripts.push(entry);
  } else {
    groups.other.push(entry);
  }
}

function formatTable(items) {
  if (items.length === 0) return '_None_\n';
  let md = '| File | Changes |\n| :--- | :--- |\n';
  for (const item of items) {
    md += `| \`${item.file}\` | \`${item.stat}\` |\n`;
  }
  return md;
}

const content = `# Review Order & Comprehensive Diff Breakdown

_Generated automatically via \`scripts/generate-review-order.cjs\` from \`git diff --numstat origin/main...HEAD\`._

**Total Reviewable Code & Documentation Summary**:
\`${totalFiles} files changed, ${totalInsertions} insertions(+), ${totalDeletions} deletions(-)\`

> [!NOTE]
> **Paths for Reviewers to Skip**:
> Raw test execution capture logs and machine-generated evidentiary dumps (\`.txt\` and \`.json\` files under \`docs/offline-sync/evidence/\` and \`docs/offline-sync/final/\`, as well as \`apps/tally-connector/deliverable/\`) have been excluded from the line counts and file lists below. Reviewers should skip these evidentiary files during PR code review as they contain verbatim runtime test logs rather than reviewed application or test logic.

---

## Recommended Reading Order

For peer reviewers evaluating the Offline Sync V2 subsystem, follow this sequenced order:

1. **Database Schema & Migrations**:
   - Outbox table structure, leasing columns, retry counters, and lease expiration functions:
     - \`supabase/migrations/20261120110000_tally_outbox_offline_upgrade.sql\`
     - \`supabase/migrations/20261120130000_claim_outbox_and_lease_functions.sql\`
     - \`supabase/migrations/20261120200000_connectors_and_claim_outbox_flag_check.sql\`
     - \`supabase/migrations/20261120230000_tally_outbox_pending_status_idx_compat.sql\`
     - \`supabase/down_migrations/20261120_phase1_down.sql\` (Rollback schema)
2. **Backend Domain & Outbox Logic**:
   - Outbox event serialization and sequencing:
     - \`apps/api/src/common/tally-outbox/tally-outbox.ts\`
   - Outbox claim, result reporting, and lease management:
     - \`apps/api/src/modules/tally/tally-push.service.ts\`
   - Order placement, alteration, and cancellation outbox triggers:
     - \`apps/api/src/modules/orders/orders.service.ts\`
   - Scoped connector authentication, token rotation, and grace periods:
     - \`apps/api/src/common/auth/connector-auth.service.ts\`
3. **Client Connector Engine**:
   - Main entry point, CLI modes, and lifecycle lock:
     - \`apps/tally-connector/src/main.ts\`
   - V2 Sync cycle, order batching, and error classification:
     - \`apps/tally-connector/src/sync-v2.ts\`
   - API client, retry budget backoff, atomic persistence, and result flush:
     - \`apps/tally-connector/src/api-client.ts\`
   - Tally Prime XML envelope generation and Unicode escaping:
     - \`apps/tally-connector/src/v2-xml.ts\`
     - \`apps/tally-connector/src/tally-client.ts\`
4. **Automated Test Suites**:
   - Isolated API secret-logging audit: \`apps/api/test/connector-secret-leak.e2e-spec.ts\`
   - Real process crash-recovery suite: \`apps/api/test/connector-crash-recovery.e2e-spec.ts\`
   - Real legacy connector backward-compatibility test: \`apps/api/test/real-legacy-connector.e2e-spec.ts\`
   - Connector secret-logging audit: \`apps/tally-connector/src/secret-logging-audit.test.ts\`
   - Connector unit and persistence tests: \`apps/tally-connector/src/*.test.ts\`

---

## Detailed File Breakdown by Group (Excluding Raw Evidence)

### 1. Migrations (\`supabase/migrations\` & \`down_migrations\`)
${formatTable(groups.migrations)}

### 2. API Source (\`apps/api/src\`)
${formatTable(groups.apiSource)}

### 3. API Tests (\`apps/api/test\` & \`*.test.ts\`)
${formatTable(groups.apiTests)}

### 4. Connector Source (\`apps/tally-connector/src\` & \`config\`)
${formatTable(groups.connectorSource)}

### 5. Connector Tests (\`apps/tally-connector/src/*.test.ts\`)
${formatTable(groups.connectorTests)}

### 6. Documentation & Scripts (\`docs/\` & \`scripts/\`)
${formatTable(groups.docsAndScripts)}

### 7. Other Files
${formatTable(groups.other)}
`;

const targetPath = path.resolve(__dirname, '../docs/offline-sync/final/REVIEW_ORDER.md');
fs.writeFileSync(targetPath, content, 'utf8');
console.log(`Generated ${targetPath} successfully from git diff --numstat (excluding raw evidence/logs).`);
