import { type AppliedOffer, tallyNarration, tallyTransporter } from '@cz/domain';

interface OrderFields {
  deliveryMode: 'Ready Delivery' | 'Scheduled Delivery';
  deliveryDate: string | null;
  expectedDelivery: string | null;
  transport: string;
  deliveryPlace: string;
  remarks: string;
}

interface Discounts {
  discountPct: number;
  discountLabel?: string | null;
  discountOfferId?: string | null;
  discount: number;
  proformaPct: number;
  proformaLabel?: string | null;
  proformaOfferId?: string | null;
  proformaDiscount: number;
  appliedOffers?: AppliedOffer[] | null;
  offers?: readonly AppliedOffer[];
}

function cleanNarrationDiscounts(discounts: Discounts) {
  const offers = discounts.offers ?? (Array.isArray(discounts.appliedOffers) ? discounts.appliedOffers : undefined);
  const hasRealDiscount = discounts.discount > 0 || Boolean(discounts.discountOfferId) || Boolean(offers?.some((o) => o.type !== 'proforma'));
  return {
    discountPct: hasRealDiscount ? discounts.discountPct : 0,
    discountLabel: discounts.discountLabel,
    discount: discounts.discount,
    proformaPct: discounts.proformaPct,
    proformaLabel: discounts.proformaLabel,
    proformaDiscount: discounts.proformaDiscount,
    ...(offers?.length ? { appliedOffers: offers } : {}),
  };
}

// What Tally's Sales Order carries beyond the lines: the Dispatch Details and a narration of the fulfilment details and discounts.
// The order screen, the invoice and the push all call this, so the office sees exactly the text Tally holds.
export function salesOrderFields(order: OrderFields & Discounts, partyAddress: string, agentName: string | null) {
  const transport = order.transport?.trim() || "Customer's own transporter";
  return {
    transporterName: tallyTransporter({ transport }),
    // Typed on the order; when blank, the party's own address.
    deliveryPlace: order.deliveryPlace.trim() || partyAddress.trim(),
    lineAgentName: agentName ?? '',
    narration: narrate({ ...order, transport }),
  };
}

// The same narration for an invoice, which restates the discounts from its own figures.
export function narrate(order: OrderFields, discounts: Discounts = order as OrderFields & Discounts): string {
  return tallyNarration(
    { delivery: { mode: order.deliveryMode, date: order.deliveryDate ?? '' }, expectedDelivery: order.expectedDelivery ?? '', transport: order.transport, remarks: order.remarks },
    cleanNarrationDiscounts(discounts),
  ).text;
}
