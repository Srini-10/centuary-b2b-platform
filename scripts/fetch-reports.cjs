const fs = require('node:fs');
const crypto = require('node:crypto');
const { createRequire } = require('node:module');
const { Client } = createRequire(require.resolve('../apps/api/package.json'))('pg');

const env = fs.readFileSync('apps/api/.env', 'utf8');
const dbUrl = env.split('\n').find(l => l.startsWith('DATABASE_URL=')).split('=')[1].trim();

function sha256File(path) {
  const content = fs.readFileSync(path);
  return crypto.createHash('sha256').update(content).digest('hex');
}

async function run() {
  const client = new Client({ connectionString: dbUrl });
  await client.connect();
  const timestamp = '20261119-140730';

  // 1. Target logins and Suresh Balan
  const usersRes = await client.query(`
    SELECT u.id, u.kind, u.login_id, u.email, u.status, u.last_login_at, u.created_at, u.updated_at,
           c.id as customer_id, c.business as customer_business,
           a.id as agent_id, a.name as agent_name,
           s.name as staff_name, s.role as staff_role
    FROM app.users u
    LEFT JOIN app.customers c ON c.user_id = u.id
    LEFT JOIN app.agents a ON a.user_id = u.id
    LEFT JOIN app.staff_profiles s ON s.user_id = u.id
    WHERE u.login_id IN ('CUST-2001', 'AGT-1001', 'admin@centuary.in', 'sales@centuary.in', 'CUST-2052', 'CUST-2053', 'CUST-2054')
       OR u.email IN ('admin@centuary.in', 'sales@centuary.in')
       OR s.name ILIKE '%Suresh%'
    ORDER BY u.created_at ASC
  `);
  const usersPath = `reports/users_${timestamp}.json`;
  fs.writeFileSync(usersPath, JSON.stringify(usersRes.rows, null, 2));
  console.log('Saved:', usersPath, 'sha256:', sha256File(usersPath));

  // 2. AGT-1001 company links
  const agtCompRes = await client.query(`
    SELECT ac.agent_id, ac.company_id, comp.name as company_name, a.name as agent_name, u.login_id
    FROM app.agent_companies ac
    JOIN app.agents a ON a.id = ac.agent_id
    JOIN app.users u ON u.id = a.user_id
    JOIN app.companies comp ON comp.id = ac.company_id
    WHERE u.login_id = 'AGT-1001'
  `);
  const agtCustCompRes = await client.query(`
    SELECT cc.customer_id, cc.company_id, cc.agent_id, cust.business, comp.name as company_name
    FROM app.customer_companies cc
    JOIN app.customers cust ON cust.id = cc.customer_id
    JOIN app.companies comp ON comp.id = cc.company_id
    WHERE cc.agent_id IN (SELECT a.id FROM app.agents a JOIN app.users u ON u.id = a.user_id WHERE u.login_id = 'AGT-1001')
  `);
  const agtPath = `reports/agt1001_${timestamp}.json`;
  fs.writeFileSync(agtPath, JSON.stringify({
    agent_companies: agtCompRes.rows,
    customer_companies_linked: agtCustCompRes.rows
  }, null, 2));
  console.log('Saved:', agtPath, 'sha256:', sha256File(agtPath));

  // 3. Sample requests
  const srRes = await client.query(`
    SELECT sr.*, comp.name as company_name, cust.business as customer_business
    FROM app.sample_requests sr
    LEFT JOIN app.companies comp ON comp.id = sr.company_id
    LEFT JOIN app.customers cust ON cust.id = sr.customer_id
    ORDER BY sr.created_at ASC
  `);
  const srPath = `reports/sample_requests_${timestamp}.json`;
  fs.writeFileSync(srPath, JSON.stringify(srRes.rows, null, 2));
  console.log('Saved:', srPath, 'sha256:', sha256File(srPath));

  // 4. Century orders 42
  const orders42Res = await client.query(`
    SELECT o.id, o.number, o.order_number, o.status, o.total, o.placed_at, o.ordered_at, o.created_at,
           o.tally_so_guid, o.tally_so_number, o.tally_so_ref, o.reject_reason,
           cust.business as customer_name, ag.name as agent_name
    FROM app.orders o
    LEFT JOIN app.customers cust ON cust.id = o.customer_id
    LEFT JOIN app.agents ag ON ag.id = o.agent_id
    WHERE o.company_id = '239308aa-9a28-4126-84cc-d1cfe3f4110e'
    ORDER BY o.number ASC
  `);
  const orders42Path = `reports/century_orders_42_${timestamp}.json`;
  fs.writeFileSync(orders42Path, JSON.stringify(orders42Res.rows, null, 2));
  console.log('Saved:', orders42Path, 'sha256:', sha256File(orders42Path));

  // 5. Test pollution rows in demo company 00000000-0000-4000-8000-000000000001
  const demoOrders = await client.query(`SELECT * FROM app.orders WHERE company_id = '00000000-0000-4000-8000-000000000001' ORDER BY created_at ASC`);
  const demoOrderItems = await client.query(`SELECT * FROM app.order_items WHERE order_id IN (SELECT id FROM app.orders WHERE company_id = '00000000-0000-4000-8000-000000000001') ORDER BY position ASC`);
  const demoOrderEvents = await client.query(`SELECT * FROM app.order_events WHERE order_id IN (SELECT id FROM app.orders WHERE company_id = '00000000-0000-4000-8000-000000000001') ORDER BY at ASC`);
  const demoInvoices = await client.query(`SELECT * FROM app.invoices WHERE company_id = '00000000-0000-4000-8000-000000000001' ORDER BY created_at ASC`);
  const demoNotifications = await client.query(`SELECT * FROM app.notifications WHERE company_id = '00000000-0000-4000-8000-000000000001' ORDER BY created_at ASC`);
  const demoCartItems = await client.query(`SELECT * FROM app.cart_items WHERE company_id = '00000000-0000-4000-8000-000000000001' ORDER BY created_at ASC`);
  const demoSampleRequests = await client.query(`SELECT * FROM app.sample_requests WHERE company_id = '00000000-0000-4000-8000-000000000001' ORDER BY created_at ASC`);
  const testUsers = await client.query(`SELECT * FROM app.users WHERE login_id IN ('CUST-2052', 'CUST-2053', 'CUST-2054') ORDER BY created_at ASC`);
  const testCustomers = await client.query(`SELECT * FROM app.customers WHERE user_id IN (SELECT id FROM app.users WHERE login_id IN ('CUST-2052', 'CUST-2053', 'CUST-2054')) ORDER BY created_at ASC`);
  const testCustomerCompanies = await client.query(`SELECT * FROM app.customer_companies WHERE customer_id IN (SELECT id FROM app.customers WHERE user_id IN (SELECT id FROM app.users WHERE login_id IN ('CUST-2052', 'CUST-2053', 'CUST-2054')))`);

  const pollutionData = {
    orders: demoOrders.rows,
    order_items: demoOrderItems.rows,
    order_events: demoOrderEvents.rows,
    invoices: demoInvoices.rows,
    notifications: demoNotifications.rows,
    cart_items: demoCartItems.rows,
    sample_requests: demoSampleRequests.rows,
    users: testUsers.rows,
    customers: testCustomers.rows,
    customer_companies: testCustomerCompanies.rows
  };
  const pollutionPath = `reports/pollution_all_tables_${timestamp}.json`;
  fs.writeFileSync(pollutionPath, JSON.stringify(pollutionData, null, 2));
  console.log('Saved:', pollutionPath, 'sha256:', sha256File(pollutionPath));

  // 6. Order approved #36 / number 38 (Interstate Party)
  const ord38Res = await client.query(`
    SELECT o.*, cust.business as customer_name, cust.gst_no as customer_gst, cust.city as customer_city, cust.address as customer_address,
           ag.name as agent_name
    FROM app.orders o
    LEFT JOIN app.customers cust ON cust.id = o.customer_id
    LEFT JOIN app.agents ag ON ag.id = o.agent_id
    WHERE o.company_id = '239308aa-9a28-4126-84cc-d1cfe3f4110e'
      AND (o.order_number = 36 OR o.number = 38)
  `);
  const ord38Id = ord38Res.rows[0]?.id;
  let ord38Items = [];
  let ord38Events = [];
  let ord38Outbox = [];
  if (ord38Id) {
    const items = await client.query(`SELECT * FROM app.order_items WHERE order_id = $1 ORDER BY position ASC`, [ord38Id]);
    ord38Items = items.rows;
    const evts = await client.query(`SELECT * FROM app.order_events WHERE order_id = $1 ORDER BY at ASC`, [ord38Id]);
    ord38Events = evts.rows;
    const ob = await client.query(`SELECT * FROM app.tally_outbox WHERE ref_id = $1 ORDER BY created_at ASC`, [ord38Id]);
    ord38Outbox = ob.rows;
  }
  const ord38Path = `reports/order38_number36_raw_${timestamp}.json`;
  fs.writeFileSync(ord38Path, JSON.stringify({
    order: ord38Res.rows,
    order_items: ord38Items,
    order_events: ord38Events,
    tally_outbox: ord38Outbox
  }, null, 2));
  console.log('Saved:', ord38Path, 'sha256:', sha256File(ord38Path));

  // 7. Check if tally_missing_vouchers exists on live DB
  const tmvCheck = await client.query(`
    SELECT table_name FROM information_schema.tables WHERE table_schema = 'app' AND table_name = 'tally_missing_vouchers'
  `);
  console.log('Live tally_missing_vouchers table exists?', tmvCheck.rows.length > 0);

  await client.end();
}

run().catch(console.error);
