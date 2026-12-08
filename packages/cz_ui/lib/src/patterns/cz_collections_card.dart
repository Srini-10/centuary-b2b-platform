import 'package:flutter/widgets.dart';

import '../components/cz_badge.dart';
import '../components/cz_card.dart';
import '../components/cz_key_value_row.dart';
import '../foundations/cz_dashed_rule.dart';
import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzDebtor {
  const CzDebtor(this.name, this.amount, {this.latePayer = false});

  final String name;
  final String amount;
  final bool latePayer;
}

// The agent home's "Pending collections": the amount to collect, the top debtors and the billed / received working.
class CzCollectionsCard extends StatelessWidget {
  const CzCollectionsCard({super.key, required this.amount, required this.debtors, required this.footer, this.onTap});

  final String amount;
  final List<CzDebtor> debtors;
  final String footer;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final kpi = t.typography.kpi;
    return CzCard(
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            spacing: 10,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 2,
                  children: [
                    Text(
                      'Pending collections',
                      style: czTextStyle(
                        size: t.typography.caption.size,
                        weight: t.typography.caption.weight,
                        color: c.textMid,
                      ),
                    ),
                    Text(
                      amount,
                      style: czTextStyle(
                        size: kpi.size,
                        weight: kpi.weight,
                        color: c.primary,
                      ).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
                    ),
                  ],
                ),
              ),
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: c.kpiIconBg,
                  borderRadius: BorderRadius.circular(t.key == CzThemeKey.modern ? 14 : 10),
                ),
                child: Center(child: CzIcon(CzIcons.indianRupee, size: 19, color: c.kpiIconFg)),
              ),
            ],
          ),
          const SizedBox(height: 8),
          const CzDashedRule(),
          const SizedBox(height: 4),
          if (debtors.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Text(
                'All invoices settled — nothing to collect.',
                style: czTextStyle(size: 12, weight: 400, color: c.textSoft),
              ),
            ),
          for (final debtor in debtors)
            CzKeyValueRow(
              label: debtor.name,
              value: debtor.amount,
              leading: debtor.latePayer
                  ? Row(
                      mainAxisSize: MainAxisSize.min,
                      spacing: 6,
                      children: [
                        // A long ledger name gives way to the badge and the amount.
                        Flexible(
                          child: Text(
                            debtor.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: czTextStyle(size: 12, weight: 400, color: c.textSoft),
                          ),
                        ),
                        const CzBadge('Late payer', tone: CzBadgeTone.err),
                      ],
                    )
                  : null,
            ),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.only(top: 7),
            decoration: BoxDecoration(
              border: Border(top: BorderSide(color: c.border)),
            ),
            child: Text(footer, style: czTextStyle(size: 11, weight: 400, color: c.textSoft, height: 1.5)),
          ),
        ],
      ),
    );
  }
}
