const { createRequire } = require('node:module');
const { Client } = createRequire(require.resolve('../apps/api/package.json'))('pg');

async function clean() {
  const client = new Client({
    host: '127.0.0.1',
    port: 54322,
    user: 'postgres',
    password: 'postgres',
    database: 'cpm_branch_test',
  });
  await client.connect();

  console.log('=== Cleaning identified test leftovers from cpm_branch_test ===');

  const testCompanyIds = [
    '7fb8d678-a11f-4584-8987-fc87bb8d8348',
    'cb11bde9-cfe1-4324-bfe9-3cfaab1b765f',
    'c3fc45ac-389c-4fc1-814c-6be21af052e9',
    '18bbb1fd-e672-4de6-aefd-ecf97ac9b211',
    '00000000-0000-4000-8000-000000000099',
  ];

  // Disable trg_prevent_order_delete for cleanup of test data
  await client.query('ALTER TABLE app.orders DISABLE TRIGGER trg_prevent_order_delete');

  // 1. Delete tally_outbox for test companies or test orders
  const outboxRes = await client.query(`
    DELETE FROM app.tally_outbox
    WHERE company_id = ANY($1::uuid[])
       OR order_id IN (
         SELECT id FROM app.orders
         WHERE company_id = ANY($1::uuid[]) OR placed_by LIKE 'Suresh Web%'
       )
  `, [testCompanyIds]);
  console.log(`Deleted ${outboxRes.rowCount} test tally_outbox rows.`);

  // 2. Delete order_items for test orders
  const itemsRes = await client.query(`
    DELETE FROM app.order_items
    WHERE order_id IN (
      SELECT id FROM app.orders
      WHERE company_id = ANY($1::uuid[]) OR placed_by LIKE 'Suresh Web%'
    )
  `, [testCompanyIds]);
  console.log(`Deleted ${itemsRes.rowCount} test order_items.`);

  // 3. Delete test orders
  const ordersRes = await client.query(`
    DELETE FROM app.orders
    WHERE company_id = ANY($1::uuid[]) OR placed_by LIKE 'Suresh Web%'
  `, [testCompanyIds]);
  console.log(`Deleted ${ordersRes.rowCount} test orders.`);

  // Re-enable trigger
  await client.query('ALTER TABLE app.orders ENABLE TRIGGER trg_prevent_order_delete');

  // 4. Delete web_voucher_counters for test companies
  const countersRes = await client.query(`
    DELETE FROM app.web_voucher_counters
    WHERE company_id = ANY($1::uuid[])
  `, [testCompanyIds]);
  console.log(`Deleted ${countersRes.rowCount} test web_voucher_counters rows.`);

  // 5. Delete customer_companies links for test companies
  const ccRes = await client.query(`
    DELETE FROM app.customer_companies
    WHERE company_id = ANY($1::uuid[])
  `, [testCompanyIds]);
  console.log(`Deleted ${ccRes.rowCount} test customer_companies links.`);

  // 6. Delete audit_log for test companies (disable trigger temporarily)
  await client.query('ALTER TABLE app.audit_log DISABLE TRIGGER audit_log_append_only');
  const auditRes = await client.query('DELETE FROM app.audit_log WHERE company_id = ANY($1::uuid[])', [testCompanyIds]);
  console.log(`Deleted ${auditRes.rowCount} test audit_log entries.`);
  await client.query('ALTER TABLE app.audit_log ENABLE TRIGGER audit_log_append_only');

  // Also clean any companies with [CLEANED] or __TEST_ prefix
  await client.query('ALTER TABLE app.audit_log DISABLE TRIGGER audit_log_append_only');
  await client.query("DELETE FROM app.audit_log WHERE company_id IN (SELECT id FROM app.companies WHERE name LIKE '[CLEANED]%' OR name LIKE '__TEST_%')");
  await client.query('ALTER TABLE app.audit_log ENABLE TRIGGER audit_log_append_only');

  await client.query("DELETE FROM app.companies WHERE name LIKE '[CLEANED]%' OR name LIKE '__TEST_%'");

  // 7. Delete test companies
  await Promise.all(
    testCompanyIds.map(async (cid) => {
      await client.query('DELETE FROM app.companies WHERE id = $1', [cid]);
      console.log(`Deleted company ${cid}.`);
    }),
  );

  // Also clean any counters on default company created by test runs
  await client.query("DELETE FROM app.web_voucher_counters WHERE company_id = '00000000-0000-4000-8000-000000000001'");

  console.log('=== Cleanup complete ===');
  await client.end();
}

clean().catch(console.error);
