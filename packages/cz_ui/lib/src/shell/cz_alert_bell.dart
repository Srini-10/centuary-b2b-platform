import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

// Header bell: a white badge with red text on solid (Modern) headers, a red badge otherwise.
class CzAlertBell extends StatelessWidget {
  const CzAlertBell({super.key, required this.count, required this.onTap});

  final int count;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final solid = t.misc.headerStyle == CzHeaderStyle.solid;
    return CzPressable(
      onTap: onTap,
      label: count > 0 ? 'Alerts, $count' : 'Alerts',
      builder: (pressed) => SizedBox.square(
        dimension: 44,
        child: Center(
          child: Opacity(
            opacity: pressed ? 0.55 : 1,
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Padding(
                  padding: const EdgeInsets.all(6),
                  child: CzIcon(CzIcons.bell, size: 20, color: c.headerText),
                ),
                if (count > 0)
                  Positioned(
                    top: 1,
                    right: 1,
                    child: Container(
                      constraints: const BoxConstraints(minWidth: 15),
                      height: 15,
                      padding: const EdgeInsets.symmetric(horizontal: 3),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: solid ? CzExtra.white : c.primary,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        '$count',
                        style: czTextStyle(size: 9, weight: 800, color: solid ? c.primary : CzExtra.white, height: 1),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
