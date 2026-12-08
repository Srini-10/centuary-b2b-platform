import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';

// Modern's floating cart bar above the tab bar while the cart has items.
class CzFloatingCartBar extends StatelessWidget {
  const CzFloatingCartBar({super.key, required this.summary, required this.onTap});

  final String summary;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return CzPressable(
      onTap: onTap,
      label: 'View cart',
      builder: (_) => Container(
        padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 16),
        decoration: BoxDecoration(
          color: c.primary,
          borderRadius: BorderRadius.circular(14),
          boxShadow: t.shadow.cartBar,
        ),
        child: Row(
          spacing: 10,
          children: [
            CzIcon(CzIcons.shoppingCart, size: 17, color: c.onPrimary, stroke: CzStroke.bold),
            Expanded(
              child: Text(
                summary,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: czTextStyle(size: 12.5, weight: t.font.wBold, color: c.onPrimary),
              ),
            ),
            Row(
              spacing: 3,
              children: [
                Text(
                  'View cart',
                  style: czTextStyle(size: 13, weight: t.font.wBold, color: c.onPrimary),
                ),
                CzIcon(CzIcons.chevronRight, size: 16, color: c.onPrimary, stroke: CzStroke.bold),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
