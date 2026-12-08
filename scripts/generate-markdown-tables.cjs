const fs = require('node:fs');
const crypto = require('node:crypto');

function sha256File(path) {
  const content = fs.readFileSync(path);
  return crypto.createHash('sha256').update(content).digest('hex');
}

// 1. Load raw files
const usersPath = 'reports/users_20261119-140730.json';
const ordersPath = 'reports/century_orders_42_20261119-140730.json';
const pollutionPath = 'reports/pollution_all_tables_20261119-140730.json';
const ord38Path = 'reports/order38_number36_raw_20261119-140730.json';

const users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
const orders = JSON.parse(fs.readFileSync(ordersPath, 'utf8'));
const pollution = JSON.parse(fs.readFileSync(pollutionPath, 'utf8'));
const ord38 = JSON.parse(fs.readFileSync(ord38Path, 'utf8'));

console.log('--- SHA256 of Raw Files ---');
console.log(usersPath + ': ' + sha256File(usersPath));
console.log(ordersPath + ': ' + sha256File(ordersPath));
console.log(pollutionPath + ': ' + sha256File(pollutionPath));
console.log(ord38Path + ': ' + sha256File(ord38Path));

// 2. Generate 42 orders table
let ordersMd = '| Request # (`number`) | Approved ORD # (`order_number`) | Status | Placed At | Total (Rs) | Tally SO Number | Tally SO Ref | Tally SO GUID |\n';
ordersMd += '| :---: | :---: | :--- | :--- | :---: | :---: | :---: | :--- |\n';
for (const o of orders) {
  const num = o.number;
  const ordNum = o.order_number ?? '—';
  const status = o.status;
  const placed = (o.placed_at ?? '').slice(0, 10);
  const total = Number(o.total).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const soNum = o.tally_so_number ?? '—';
  const soRef = o.tally_so_ref ?? '—';
  const guid = o.tally_so_guid ? '`' + o.tally_so_guid.slice(-16) + '`' : '—';
  ordersMd += `| ${num} | ${ordNum} | ${status} | ${placed} | ${total} | ${soNum} | ${soRef} | ${guid} |\n`;
}
fs.writeFileSync('reports/table_orders_42.md', ordersMd);

// 3. Generate Users table
let usersMd = '| Login ID | User ID (`app.users`) | Kind | Name / Business | Profile ID (`customers`/`agents`/`staff`) | Last Sign-In (UTC) |\n';
usersMd += '| :--- | :--- | :--- | :--- | :--- | :--- |\n';
for (const u of users) {
  const profileId = u.customer_id ?? u.agent_id ?? 'staff profile';
  const name = u.customer_business ?? u.agent_name ?? u.staff_name ?? '—';
  const lastLogin = u.last_login_at ? u.last_login_at.replace('T', ' ').replace('Z', ' UTC') : 'NULL';
  usersMd += `| \`${u.login_id}\` | \`${u.id}\` | ${u.kind} | ${name} | \`${profileId}\` | ${lastLogin} |\n`;
}
fs.writeFileSync('reports/table_users.md', usersMd);

// 4. Generate Order 36/38 outbox table
let obMd = '| # | Outbox ID | Action | Created At (UTC) | Payload Ref | Payload Total | Sales Ledger | State | Outbox Status | Result |\n';
obMd += '| :---: | :--- | :---: | :--- | :---: | :---: | :--- | :--- | :---: | :--- |\n';
ord38.tally_outbox.forEach((ob, idx) => {
  const so = ob.payload?.salesOrder;
  const created = (ob.created_at ?? '').replace('T', ' ').replace('Z', '');
  obMd += `| ${idx+1} | \`${ob.id}\` | \`${ob.action}\` | ${created} | \`${so?.ref ?? '—'}\` | ₹${Number(so?.total ?? 0).toLocaleString('en-IN')} | \`${so?.salesLedger ?? '—'}\` | ${so?.state ?? '—'} | \`${ob.status}\` | \`${ob.result}\` |\n`;
});
fs.writeFileSync('reports/table_order38_outbox.md', obMd);

console.log('Tables successfully written to reports/');
