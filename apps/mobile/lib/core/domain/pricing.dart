import 'package:cz_ui/cz_ui.dart';

// Port of @cz/domain pricing.ts: same operation order and JS rounding, so cart totals match the server to the rupee.
const discountSlabs = [(min: 250000, pct: 5), (min: 120000, pct: 3), (min: 60000, pct: 2)];

typedef PricedLine = ({String productId, num qty, num price, String? lineStatus});

typedef ProformaOffer = ({String id, num minAmount, num pct, bool active});

class Totals {
  const Totals({
    required this.subtotal,
    required this.discountPct,
    required this.discount,
    required this.taxable,
    required this.cgst,
    required this.sgst,
    required this.gst,
    required this.total,
  });

  final double subtotal;
  final double discountPct;
  final double discount;
  final double taxable;
  final double cgst;
  final double sgst;
  final double gst;
  final double total;

  Map<String, num> toJson() => {
    'subtotal': subtotal,
    'discountPct': discountPct,
    'discount': discount,
    'taxable': taxable,
    'cgst': cgst,
    'sgst': sgst,
    'gst': gst,
    'total': total,
  };
}

class ProformaTotals extends Totals {
  const ProformaTotals({
    required super.subtotal,
    required super.discountPct,
    required super.discount,
    required super.taxable,
    required super.cgst,
    required super.sgst,
    required super.gst,
    required super.total,
    required this.proformaPct,
    required this.proformaDiscount,
  });

  final double proformaPct;
  final double proformaDiscount;

  @override
  Map<String, num> toJson() => {...super.toJson(), 'proformaPct': proformaPct, 'proformaDiscount': proformaDiscount};
}

double slabFor(num subtotal) {
  for (final slab in discountSlabs) {
    if (subtotal >= slab.min) return slab.pct.toDouble();
  }
  return 0;
}

Totals calcTotals(Iterable<PricedLine> items, Map<String, num> gstRates) {
  var subtotal = 0.0;
  var gst = 0.0;
  for (final item in items) {
    if (item.lineStatus == 'rejected') continue;
    final line = item.qty * item.price;
    subtotal += line;
    gst += line * (gstRates[item.productId] ?? 5) / 100;
  }
  final discountPct = slabFor(subtotal);
  final discount = jsRound(subtotal * discountPct / 100);
  final taxable = subtotal - discount;
  final gstAdj = jsRound(gst * (subtotal != 0 ? taxable / subtotal : 1));
  final cgst = jsRound(gstAdj / 2);
  return Totals(
    subtotal: subtotal,
    discountPct: discountPct,
    discount: discount,
    taxable: taxable,
    cgst: cgst,
    sgst: gstAdj - cgst,
    gst: gstAdj,
    total: taxable + gstAdj,
  );
}

ProformaOffer? proformaOfferFor(Iterable<ProformaOffer> offers, num subtotal) {
  ProformaOffer? best;
  for (final offer in offers) {
    if (offer.active && subtotal >= offer.minAmount && (best == null || offer.pct > best.pct)) best = offer;
  }
  return best;
}

ProformaTotals withProforma(Totals t, num pct) {
  if (pct == 0) {
    return ProformaTotals(
      subtotal: t.subtotal,
      discountPct: t.discountPct,
      discount: t.discount,
      taxable: t.taxable,
      cgst: t.cgst,
      sgst: t.sgst,
      gst: t.gst,
      total: t.total,
      proformaPct: 0,
      proformaDiscount: 0,
    );
  }
  final extra = jsRound(t.taxable * pct / 100);
  final taxable = t.taxable - extra;
  final gst = jsRound(t.gst * (t.taxable != 0 ? taxable / t.taxable : 1));
  final cgst = jsRound(gst / 2);
  return ProformaTotals(
    subtotal: t.subtotal,
    discountPct: t.discountPct,
    discount: t.discount,
    taxable: taxable,
    cgst: cgst,
    sgst: gst - cgst,
    gst: gst,
    total: taxable + gst,
    proformaPct: pct.toDouble(),
    proformaDiscount: extra,
  );
}
