import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

// The customer's outstanding total on the brand tint, four points above the KPI numerals.
class CzBalanceCard extends StatelessWidget {
  const CzBalanceCard({super.key, required this.label, required this.amount});

  final String label;
  final String amount;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final kpi = t.typography.kpi;
    return Container(
      padding: EdgeInsets.all(t.space.cardPad),
      decoration: BoxDecoration(
        color: t.key == CzThemeKey.modern ? c.bgSubtle : c.primarySoft,
        border: Border.all(color: c.primarySoftBorder),
        borderRadius: BorderRadius.circular(t.radius.card),
        boxShadow: t.shadow.card,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 2,
        children: [
          Text(
            label,
            style: czTextStyle(size: t.typography.caption.size, weight: t.typography.caption.weight, color: c.textMid),
          ),
          Text(
            amount,
            style: czTextStyle(
              size: kpi.size + 4,
              weight: kpi.weight,
              color: c.primary,
            ).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
          ),
        ],
      ),
    );
  }
}
