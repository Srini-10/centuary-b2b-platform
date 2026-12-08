// What Tally has to hold about a party before a request can become an order. Both facts come from the platform's own
// copy of the Tally ledger, never from what the caller sent, so a modified payload cannot answer for them.
export type ApprovalParty = { business: string; gstNo: string | null | undefined; mobile: string | null | undefined };

// GSTIN: 2-digit state code + 10-character PAN + entity number + "Z" + checksum, as 33AAGCR4471F1Z5.
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const isGstin = (value: string) => GSTIN_RE.test(value.trim().toUpperCase());

// A debtor whose ledger was cut before phones were kept arrives as an em dash, and fewer than ten digits is a number
// nobody can call. Both are as missing as a blank.
export const hasPhone = (value: string | null | undefined) => (value?.match(/\d/g)?.length ?? 0) >= 10;

// Every reason this request cannot be approved yet, worded for the office to act on in Tally itself.
export function approvalIssues(party: ApprovalParty): string[] {
  const gstNo = (party.gstNo ?? '').trim();
  const issues: string[] = [];
  if (!gstNo) issues.push(`${party.business} has no GSTIN in Tally. Enter it on the party's ledger there and sync before this request can be approved.`);
  else if (!isGstin(gstNo)) issues.push(`${party.business} holds "${gstNo}", which is not a valid 15-character GSTIN. Correct it in Tally and sync.`);
  if (!hasPhone(party.mobile)) issues.push(`${party.business} has no phone number in Tally. Enter it on the party's ledger there and sync before this request can be approved.`);
  return issues;
}

// The agent a party is filed under is the agency that owns it. Booking its order under another agent would hand that agency's
// customer over and carry the wrong agency into Tally and onto the order form, so the payload's agent must match the assignment.
export function agencyPairingIssue(party: { business: string; assignedTo: string | null; assignedName: string | null }, agentId: string): string | null {
  if (!party.assignedTo || party.assignedTo === agentId) return null;
  return `${party.business} belongs to ${party.assignedName ?? 'another agent'} in this company. Move the party to the new agent first, then place the order.`;
}
