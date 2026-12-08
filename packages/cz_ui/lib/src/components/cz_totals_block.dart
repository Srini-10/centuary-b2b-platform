import 'package:flutter/widgets.dart';

import '../format/cz_format.dart';
import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';
import 'cz_key_value_row.dart';

class CzTotalsBlock extends StatelessWidget {
  const CzTotalsBlock({
    super.key,
    required this.subtotal,
    required this.discountPct,
    required this.discount,
    required this.taxable,
    required this.cgst,
    required this.sgst,
    required this.total,
    this.proformaPct = 0,
    this.proformaDiscount = 0,
    this.igst = 0,
    this.showSlab = false,
    this.hideTax = false,
  });

  final num subtotal;
  final num discountPct;
  final num discount;
  final num taxable;
  final num cgst;
  final num sgst;
  final num total;
  final num proformaPct;
  final num proformaDiscount;
  // Inter-state invoices carry IGST instead of CGST + SGST.
  final num igst;
  final bool showSlab;
  final bool hideTax;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final eligibleParts = [
      if (discountPct > 0) '${qtyLabel(discountPct)}% volume discount',
      if (proformaPct > 0) '${qtyLabel(proformaPct)}% proforma discount',
    ].join(' + ');
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        CzKeyValueRow(label: 'Subtotal', value: inr(subtotal)),
        if (discountPct > 0)
          CzKeyValueRow(
            label: 'Volume discount eligible',
            value: '${qtyLabel(discountPct)}% (Eligible)',
            saving: true,
          ),
        if (proformaPct > 0)
          CzKeyValueRow(
            label: 'Proforma advance discount',
            value: '${qtyLabel(proformaPct)}% (Eligible)',
            saving: true,
          ),
        if (!hideTax) ...[
          CzKeyValueRow(label: 'Taxable value', value: inr(taxable)),
          if (igst <= 0 || cgst != 0 || sgst != 0) ...[
            CzKeyValueRow(label: 'CGST', value: inr(cgst)),
            CzKeyValueRow(label: 'SGST', value: inr(sgst)),
          ],
          if (igst > 0) CzKeyValueRow(label: 'IGST', value: inr(igst)),
        ],
        Padding(
          padding: const EdgeInsets.only(top: 10, bottom: 2),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Total',
                style: czTextStyle(size: 13.5, weight: t.font.wBold, color: c.text),
              ),
              Text(
                inr(total),
                style: czTextStyle(
                  size: 16,
                  weight: t.font.wBold,
                  color: c.text,
                ).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
              ),
            ],
          ),
        ),
        if (showSlab && (discountPct > 0 || proformaPct > 0))
          Container(
            margin: const EdgeInsets.only(top: 8),
            padding: const EdgeInsets.symmetric(vertical: 7, horizontal: 11),
            decoration: BoxDecoration(color: c.successBg, borderRadius: BorderRadius.circular(t.radius.input)),
            child: Row(
              spacing: 6,
              children: [
                CzIcon(CzIcons.badgePercent, size: 14, color: c.success),
                Expanded(
                  child: Text(
                    'Eligible for $eligibleParts',
                    style: czTextStyle(size: 12, weight: t.font.wBold, color: c.success),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}
