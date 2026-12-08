const { createRequire } = require('node:module');
const { Client } = createRequire(require.resolve('../apps/api/package.json'))('pg');

async function main() {
  const client = new Client({
    host: '127.0.0.1',
    port: 54322,
    user: 'postgres',
    password: 'postgres',
    database: 'cpm_branch_test',
  });
  await client.connect();

  console.log('=== 1. COMPANIES IN cpm_branch_test ===');
  const companiesRes = await client.query('SELECT id, name, tally_name, enabled, offline_sync_v2 FROM app.companies ORDER BY name');
  console.log(JSON.stringify(companiesRes.rows, null, 2));

  console.log('\n=== 2. WEB VOUCHER COUNTERS IN cpm_branch_test ===');
  const countersRes = await client.query('SELECT * FROM app.web_voucher_counters');
  console.log(JSON.stringify(countersRes.rows, null, 2));

  console.log('\n=== 3. ORDERS WITH VOUCHER_NO OR TEST NAMES ===');
  const ordersRes = await client.query(`
    SELECT id, company_id, number, voucher_no, status, placed_by, placed_at
    FROM app.orders
    WHERE voucher_no IS NOT NULL OR placed_by LIKE '%Web%' OR number >= 100000
    ORDER BY created_at DESC
    LIMIT 20
  `);
  console.log(JSON.stringify(ordersRes.rows, null, 2));

  console.log('\n=== 4. TOTAL ROW COUNTS ===');
  const totalOrders = await client.query('SELECT count(*) FROM app.orders');
  const totalCompanies = await client.query('SELECT count(*) FROM app.companies');
  const totalOutbox = await client.query('SELECT count(*) FROM app.tally_outbox');
  console.log({
    companies: totalCompanies.rows[0].count,
    orders: totalOrders.rows[0].count,
    tally_outbox: totalOutbox.rows[0].count,
  });

  await client.end();
}

main().catch(console.error);
