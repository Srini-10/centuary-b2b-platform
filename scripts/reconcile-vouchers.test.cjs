const assert = require('node:assert');
const { test } = require('node:test');
const { computeConfidence, normalizeParty } = require('./reconcile-vouchers.cjs');

test('reconcile-vouchers strict confidence matching', () => {
  assert.strictEqual(normalizeParty('Tirupur Knit Fashions – 641603'), 'tirupurknitfashions641603');
  assert.strictEqual(normalizeParty('Agent party'), 'agentparty');

  const order1 = {
    number: 29,
    order_number: 28,
    customer_name: 'Tirupur Knit Fashions',
    total: 64680,
    placed_at: '2026-11-13T00:00:00Z',
  };
  const voucher1 = {
    voucherNumber: '28/26-27',
    orderRef: '28/26-27',
    party: 'Tirupur Knit Fashions',
    amount: 64680,
    date: '2026-11-13',
  };
  assert.strictEqual(computeConfidence(order1, voucher1).confidence, 'High');

  const order2 = {
    number: 22,
    order_number: 22,
    customer_name: 'Agent party',
    total: 72000,
    placed_at: '2026-11-05T00:00:00Z',
  };
  const voucher2 = {
    voucherNumber: '22/26-27',
    orderRef: '22/26-27',
    party: 'Agent party',
    amount: 73440,
    date: '20261105',
  };
  assert.strictEqual(computeConfidence(order2, voucher2).confidence, 'High');

  const order3 = {
    number: 99,
    order_number: null,
    customer_name: 'Sakthi Apparels',
    total: 36000,
    placed_at: '2026-11-06T00:00:00Z',
  };
  const voucher3 = {
    voucherNumber: '25/26-27',
    orderRef: '25/26-27',
    party: 'Sakthi Apparels',
    amount: 36000,
    date: '20261106',
  };
  assert.strictEqual(computeConfidence(order3, voucher3).confidence, 'None', 'Ambiguous voucher number must be None');

  const voucherDifferentDateAndAmt = {
    voucherNumber: '22/26-27',
    orderRef: '22/26-27',
    party: 'Agent party',
    amount: 10000,
    date: '20260401',
  };
  assert.strictEqual(computeConfidence(order2, voucherDifferentDateAndAmt).confidence, 'None', 'Mismatched date and amount must be None');
});
