import 'package:cz_ui/cz_ui.dart' show qtyLabel;

import '../api/generated/export.dart' hide Totals;
import 'order_flow.dart';
import 'pricing.dart' hide ProformaOffer;

// Port of @cz/domain ordering.ts helpers the app needs to show carts and orders.
const qtyStep = 50;

const transportOptions = [
  'Centuary logistics',
  "Customer's own transporter",
  'Customer pickup at mill',
  'No preference',
];

String unitAbbr(Unit unit) {
  switch (unit) {
    case Unit.kgs:
      return 'kg';
    case Unit.pieces:
      return 'pcs';
    case Unit.pairs:
      return 'pair';
    case Unit.bundles:
      return 'bdl';
    case Unit.meters:
    default:
      return 'm';
  }
}

String unitName(Unit unit) {
  switch (unit) {
    case Unit.kgs:
      return 'kg';
    case Unit.pieces:
      return 'piece';
    case Unit.pairs:
      return 'pair';
    case Unit.bundles:
      return 'bundle';
    case Unit.meters:
    default:
      return 'metre';
  }
}

// Orders no longer ask for colour, size or GSM; older orders still carry them, so only the parts a line has are shown.
String variantText({String? color, String? size, int? gsm}) => [
  if (color != null && color.isNotEmpty) color,
  if (size != null && size.isNotEmpty) size,
  if (gsm != null) '$gsm GSM',
].join(' · ');

// A width written as a plain number, 2.4 and 2 (not 2.0), the same text the API's width list uses.
String widthLabel(num wth) => wth == wth.truncateToDouble() ? wth.toInt().toString() : wth.toString();

// " · 4 tan × 30 m" or " · Cut 30 m"; the order detail shows the tan in brackets instead.
String cutSuffix({num? tan, num? cutPiece, num? cutLen, required Unit unit, bool bracketed = false}) {
  if (tan != null && tan != 0) {
    return bracketed
        ? ' (${_n(tan)} tan × ${_n(cutPiece)} ${unitAbbr(unit)})'
        : ' · ${_n(tan)} tan × ${_n(cutPiece)} ${unitAbbr(unit)}';
  }
  if (cutLen != null && cutLen != 0) return ' · Cut ${_n(cutLen)} ${unitAbbr(unit)}';
  return '';
}

String qtyText(num qty) => _n(qty);

String _n(num? value) => qtyLabel(value);

// The cart's live booking totals, matching packages/domain orderValue() and orders.service storedTotals():
// goods subtotal without invented discounts/tax; eligible company offer %s are shown alongside for Tally billing.
ProformaTotals cartTotals(Cart cart) {
  final base = calcTotals([
    for (final (i, line) in cart.lines.indexed) (productId: '$i', qty: line.qty, price: line.price, lineStatus: null),
  ], const {});
  final volume = bestDiscountOffer(cart.offers, base.subtotal);
  final proforma = cartOffer(cart, base.subtotal);
  return ProformaTotals(
    subtotal: base.subtotal,
    discountPct: (volume?.pct ?? 0).toDouble(),
    discount: 0,
    taxable: base.subtotal,
    cgst: 0,
    sgst: 0,
    gst: 0,
    total: base.subtotal,
    proformaPct: (proforma?.pct ?? 0).toDouble(),
    proformaDiscount: 0,
  );
}

ProformaOffer? bestDiscountOffer(List<ProformaOffer> offers, num subtotal) {
  ProformaOffer? best;
  for (final o in offers) {
    if (o.type != OfferType.proforma && subtotal >= o.minAmount && (best == null || o.pct > best.pct)) best = o;
  }
  return best;
}

ProformaOffer? cartOffer(Cart cart, [num? subtotal]) {
  if (cart.checkout.payMode != PayMode.proforma) return null;
  final target = subtotal ?? calcTotals([
    for (final (i, line) in cart.lines.indexed) (productId: '$i', qty: line.qty, price: line.price, lineStatus: null),
  ], const {}).subtotal;
  ProformaOffer? best;
  for (final o in cart.offers) {
    if (o.type == OfferType.proforma && target >= o.minAmount && (best == null || o.pct > best.pct)) best = o;
  }
  return best;
}

// The next volume/general offer threshold in this company's active offers, for the "Add ₹X more" nudge.
({num min, num pct})? nextOffer(List<ProformaOffer> offers, num subtotal) {
  final eligible = bestDiscountOffer(offers, subtotal);
  final currentPct = eligible?.pct ?? 0;
  final candidates = [
    for (final o in offers)
      if (o.type != OfferType.proforma && o.minAmount > subtotal && o.pct > currentPct) o,
  ]..sort((a, b) => a.minAmount.compareTo(b.minAmount));
  if (candidates.isEmpty) return null;
  return (min: candidates.first.minAmount, pct: candidates.first.pct);
}

// Kept for backward compatibility with legacy slab tests.
({num min, num pct})? nextSlab(num subtotal) {
  for (final slab in discountSlabs.reversed) {
    if (subtotal < slab.min) return (min: slab.min, pct: slab.pct);
  }
  return null;
}

// Every status a party can filter by, proforma states and branches included.
final allStatuses = [...proformaFlow, ...orderBranches];

// >= 80% of ordered metres counts as Fully Packed (0% is Not Packed; >0% to <80% is Partially packed).
bool isFullyPackedMetres(num orderedMetres, num packedMetres) {
  if (packedMetres <= 0) return false;
  if (orderedMetres <= 0) return true;
  return (packedMetres * 100).round() * 100 >= (orderedMetres * 100).round() * 80;
}

// Floored integer packing percentage (0-100), capped at 100 so 79.99% displays as 79 and 99.99% as 99.
int packingPct(num orderedMetres, num packedMetres) {
  if (packedMetres <= 0) return 0;
  if (orderedMetres <= 0) return 100;
  final o = (orderedMetres * 100).round();
  if (o <= 0) return 100;
  return ((packedMetres * 100).round() * 100 ~/ o).clamp(0, 100);
}

String packingProgressLabel(num orderedMetres, num packedMetres, {bool? fullyPacked}) {
  if ((fullyPacked ?? false) || isFullyPackedMetres(orderedMetres, packedMetres)) return 'Fully Packed';
  if (packedMetres <= 0) return 'Not Packed';
  return '${packingPct(orderedMetres, packedMetres)}% Packed';
}

bool isPartiallyPackedMetres(num orderedMetres, num packedMetres, [OrderStatus? status]) {
  if (status != null &&
      const {OrderStatus.closed, OrderStatus.cancelled, OrderStatus.rejected}.contains(status)) {
    return false;
  }
  return packedMetres > 0 && orderedMetres > 0 && !isFullyPackedMetres(orderedMetres, packedMetres);
}
