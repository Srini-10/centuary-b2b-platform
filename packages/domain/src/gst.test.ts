import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { destinationState, isInterStateSupply } from './gst.js';

describe('GST interstate detection by party ledger state', () => {
  it('treats same-state party ledger as intrastate even when deliveryPlace is out-of-state', () => {
    assert.equal(
      isInterStateSupply('33AACCC6966G1ZM', '33AAGCR4471F1Z5', 'Erode', 'Bangalore', 'Tamil Nadu', 'Tamil Nadu'),
      false,
    );
    assert.equal(
      isInterStateSupply('33AACCC6966G1ZM', '33AAGCR4471F1Z5', 'Erode', 'Bangalore'),
      false,
    );
  });

  it('treats different-state party ledger as interstate even without GSTIN', () => {
    assert.equal(
      isInterStateSupply('33AACCC6966G1ZM', '', 'Chennai', 'Erode', 'Karnataka', 'Tamil Nadu'),
      true,
    );
  });

  it('uses partyState then GSTIN for destinationState instead of deliveryPlace', () => {
    assert.equal(destinationState('33AAGCR4471F1Z5', 'Bangalore', 'Erode', 'Tamil Nadu', 'Tamil Nadu'), 'Tamil Nadu');
    assert.equal(destinationState('33AAGCR4471F1Z5', 'Bangalore', 'Erode', 'Tamil Nadu'), 'Tamil Nadu');
  });
});
