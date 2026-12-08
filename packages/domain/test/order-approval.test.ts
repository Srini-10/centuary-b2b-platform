import { describe, expect, it } from 'vitest';
import { agencyPairingIssue, approvalIssues, hasPhone, isGstin, missingTaxLedgers } from '../src/index.js';

const party = { business: 'Sri Lakshmi Textiles', gstNo: '33AAGCR4471F1Z5', mobile: '+91 98400 12345' };

describe('approval demands what Tally holds about the party', () => {
  it('accepts a ledger carrying a valid GSTIN and a reachable phone', () => {
    expect(approvalIssues(party)).toEqual([]);
  });

  it('names each missing fact and points at the ledger in Tally', () => {
    const issues = approvalIssues({ business: 'Anna Mills', gstNo: '', mobile: '' });
    expect(issues).toHaveLength(2);
    expect(issues[0]).toContain('Anna Mills has no GSTIN in Tally');
    expect(issues[1]).toContain('Anna Mills has no phone number in Tally');
    expect(issues.every((issue) => issue.includes('sync'))).toBe(true);
  });

  it('refuses a GSTIN that is not the fifteen characters GST holds to', () => {
    const issues = approvalIssues({ ...party, gstNo: '33AAGCR4471F1' });
    expect(issues[0]).toMatch(/not a valid 15-character GSTIN/);
  });

  it('treats the dash a truncated ledger arrives as and a short number as no phone at all', () => {
    expect(hasPhone('—')).toBe(false);
    expect(hasPhone('98400')).toBe(false);
    expect(isGstin('33aagcr4471f1z5')).toBe(true);
    expect(isGstin('33AAGCR4471F1Z65')).toBe(false);
  });

  it('asks nothing of a party whose order was already booked, only of one still waiting', () => {
    expect(approvalIssues({ ...party, mobile: null })).toHaveLength(1);
    expect(approvalIssues({ ...party, gstNo: undefined })).toHaveLength(1);
  });
});

describe('the agency that owns the party', () => {
  const assigned = { business: 'Sri Lakshmi Textiles', assignedTo: 'agent-1', assignedName: 'K. Raman' };

  it('lets an order name the agent the party is filed under, or none at all', () => {
    expect(agencyPairingIssue(assigned, 'agent-1')).toBeNull();
    expect(agencyPairingIssue({ ...assigned, assignedTo: null }, 'agent-2')).toBeNull();
  });

  it('refuses to hand another agency\'s customer over', () => {
    expect(agencyPairingIssue(assigned, 'agent-2')).toMatch(/belongs to K\. Raman in this company/);
  });
});

describe('a Sales Order is only sent with the ledgers the office named', () => {
  const ledgers = { discountLedger: 'Discount', cgstLedger: 'CGST', sgstLedger: 'SGST', igstLedger: 'IGST' };

  it('sends an order whose every amount has a ledger behind it', () => {
    expect(missingTaxLedgers({ discount: 100, cgst: 9, sgst: 9, igst: 0, ...ledgers })).toBeNull();
  });

  it('holds back the amount that would vanish from the voucher and says which name is missing', () => {
    expect(missingTaxLedgers({ discount: 0, cgst: 9, sgst: 9, igst: 18, ...ledgers, igstLedger: '' })).toMatch(/no IGST ledger/);
    expect(missingTaxLedgers({ discount: 0, cgst: 9, sgst: 9, igst: 0, ...ledgers, cgstLedger: '  ' })).toMatch(/no CGST ledger/);
    expect(missingTaxLedgers({ discount: 0, cgst: 9, sgst: 9, igst: 0, ...ledgers, discountLedger: '', sgstLedger: '' })).toMatch(
      /no SGST ledger/,
    );
  });

  it('leaves an amount of nothing alone — no ledger is asked for a rupee that is not owed', () => {
    expect(missingTaxLedgers({ discount: 0, cgst: 0, sgst: 0, igst: 0, discountLedger: '', cgstLedger: '', sgstLedger: '', igstLedger: '' })).toBeNull();
  });
});
