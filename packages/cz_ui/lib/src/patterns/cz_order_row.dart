import 'package:flutter/widgets.dart';

import '../components/cz_badge.dart';
import '../components/cz_list_row.dart';
import '../components/cz_status_chip.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';

// An order in a list: icon tile, number and a detail line, the value over its status chip.
class CzOrderRow extends StatelessWidget {
  const CzOrderRow({
    super.key,
    required this.icon,
    required this.title,
    required this.sub,
    required this.value,
    required this.status,
    this.partiallyPacked = false,
    this.packingLabel,
    this.onTap,
    this.divider = true,
    this.large = false,
  });

  final CzIcons icon;
  final String title;
  final String sub;
  final String value;
  final String status;
  final bool partiallyPacked;
  final String? packingLabel;
  final VoidCallback? onTap;
  final bool divider;
  // The agent's list sets the value a half-size larger.
  final bool large;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    return CzListRow(
      icon: icon,
      title: title,
      sub: sub,
      onTap: onTap,
      divider: divider,
      trailing: Column(
        crossAxisAlignment: CrossAxisAlignment.end,
        spacing: 3,
        children: [
          Text(
            value,
            style: czTextStyle(
              size: large ? 12.5 : 12,
              weight: t.font.wBold,
              color: t.color.text,
            ).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
          ),
          if (partiallyPacked)
            Wrap(
              spacing: 4,
              runSpacing: 3,
              alignment: WrapAlignment.end,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                CzBadge(packingLabel ?? 'Partially packed', tone: CzBadgeTone.warn),
                CzStatusChip(status, small: true),
              ],
            )
          else
            CzStatusChip(status, small: true),
        ],
      ),
    );
  }
}
