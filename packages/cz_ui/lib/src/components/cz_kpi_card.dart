import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';

class CzKpiCard extends StatelessWidget {
  const CzKpiCard({
    super.key,
    required this.icon,
    required this.label,
    required this.value,
    this.sub,
    this.onTap,
    this.chevron = true,
  });

  final CzIcons icon;
  final String label;
  final String value;
  final String? sub;
  final VoidCallback? onTap;
  // The app's home cards are tappable without the admin's chevron.
  final bool chevron;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final kpi = t.typography.kpi;
    // The numeral keeps one line: long figures step down in size and weight instead of wrapping, as in the prototype.
    final needed = value.length * kpi.size * 0.55;
    final size = needed <= 98 ? kpi.size : math.max(kpi.size * 0.45, 98 / (value.length * 0.55));
    final ratio = size / kpi.size;
    final weight = ratio > 0.9
        ? kpi.weight
        : ratio > 0.75
        ? math.max(650, kpi.weight - 50)
        : math.max(600, kpi.weight - 100);
    final spacing = ratio > 0.9 ? 0.0 : (ratio > 0.75 ? -0.01 : -0.02) * size;
    return CzPressable(
      onTap: onTap,
      button: onTap != null,
      builder: (pressed) => AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        padding: EdgeInsets.all(t.space.cardPad),
        clipBehavior: Clip.hardEdge,
        decoration: BoxDecoration(
          color: c.bgSurface,
          border: Border.all(color: c.border),
          borderRadius: BorderRadius.circular(t.radius.card),
          boxShadow: pressed ? t.shadow.cardHover : t.shadow.card,
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 12,
          children: [
            Container(
              width: 36,
              height: 36,
              alignment: Alignment.center,
              decoration: BoxDecoration(color: c.kpiIconBg, borderRadius: BorderRadius.circular(9)),
              child: CzIcon(icon, size: 18, color: c.kpiIconFg, stroke: CzStroke.bold),
            ),
            Flexible(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    label,
                    style: czTextStyle(
                      size: t.typography.caption.size,
                      weight: t.typography.caption.weight,
                      color: c.textMid,
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(top: 2),
                    // The size steps above keep the prototype's look; whatever still doesn't fit the real column (narrow
                    // phones, large text) scales down rather than losing digits at the card edge.
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerLeft,
                      child: Text(
                        value,
                        maxLines: 1,
                        softWrap: false,
                        style: czTextStyle(
                          size: size,
                          weight: weight,
                          color: c.text,
                          height: kpi.height,
                          letterSpacing: spacing,
                        ).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
                      ),
                    ),
                  ),
                  if (sub case final sub?)
                    Padding(
                      padding: const EdgeInsets.only(top: 3),
                      child: Text(sub, style: czTextStyle(size: 11, weight: 400, color: c.textSoft)),
                    ),
                ],
              ),
            ),
            if (onTap != null && chevron)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: CzIcon(CzIcons.chevronRight, size: 15, color: c.textFaint),
              ),
          ],
        ),
      ),
    );
  }
}
