// Party defaults for new orders:
// - Delivery place comes strictly from Tally's ledger value (UDF:LEDDELIVERYPLACE); stays empty when unset.
// - Transport comes from Tally master first, falling back to last live order (or mill default in the dialog).
export type PartyOrderHistory = {
  city?: string | null;
  address?: string | null;
  deliveryPlace?: string | null;
  transportName?: string | null;
  lastDeliveryPlace?: string | null;
  lastTransport?: string | null;
};

// The platform writes an em dash or dashes where a field holds nothing, so it never starts an order on "—".
const BLANK = new Set(['', '—', '–', '-', '--']);
export const filled = (value: string | null | undefined) => {
  const trimmed = value?.trim() ?? '';
  return BLANK.has(trimmed) ? '' : trimmed;
};

export function partyDefaults(party: PartyOrderHistory) {
  return {
    deliveryPlace: filled(party.deliveryPlace),
    // Tally master transport wins over the last order's transport so that any update
    // in Tally (e.g. changing a party's transport ledger) is reflected immediately.
    transport: filled(party.transportName) || filled(party.lastTransport),
  };
}
