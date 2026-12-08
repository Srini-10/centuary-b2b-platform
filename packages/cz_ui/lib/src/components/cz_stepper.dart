import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../format/cz_format.dart';
import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

// Compact is the product-card control: "ADD" until there is a quantity, then a solid brand stepper in the same footprint.
class CzStepper extends StatelessWidget {
  const CzStepper({
    super.key,
    required this.qty,
    required this.onChanged,
    this.step = 50,
    this.min = 0,
    this.compact = false,
  });

  final num qty;
  final ValueChanged<num> onChanged;
  final num step;
  final num min;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final modern = t.key == CzThemeKey.modern;
    if (compact && qty <= 0) {
      return CzPressable(
        onTap: () => onChanged(step),
        label: 'Add',
        builder: (pressed) => AnimatedContainer(
          duration: const Duration(milliseconds: 150),
          height: 38,
          constraints: const BoxConstraints(minWidth: 66),
          padding: const EdgeInsets.symmetric(horizontal: 12),
          decoration: BoxDecoration(
            color: modern ? c.bgSurface : (pressed ? c.primaryTint : c.primarySoft),
            borderRadius: BorderRadius.circular(modern ? 8 : t.radius.button),
            border: Border.all(color: modern ? c.primary : c.primarySoftBorder, width: modern ? 1.5 : 1),
          ),
          child: Center(
            widthFactor: 1,
            child: Text(
              'ADD',
              style: czTextStyle(
                size: 12,
                weight: t.font.wBold,
                color: modern ? c.primary : c.brandText,
                letterSpacing: 0.6,
              ),
            ),
          ),
        ),
      );
    }
    final fg = compact ? c.onPrimary : c.text;
    Widget button(CzIcons icon, String label, num next) => CzPressable(
      onTap: () => onChanged(next),
      label: label,
      builder: (pressed) => Container(
        width: 34,
        height: 34,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: compact ? (pressed ? CzExtra.onDarkBubble : null) : (pressed ? c.border : c.bgInset),
          borderRadius: BorderRadius.circular(6),
        ),
        child: CzIcon(icon, size: 14, color: fg, stroke: CzStroke.bold),
      ),
    );
    return Container(
      padding: const EdgeInsets.all(2),
      decoration: BoxDecoration(
        color: compact ? c.primary : c.bgSurface,
        borderRadius: BorderRadius.circular(8),
        border: compact ? null : Border.all(color: c.borderStrong),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 2,
        children: [
          button(CzIcons.minus, 'Decrease', math.max(min, qty - step)),
          ConstrainedBox(
            constraints: const BoxConstraints(minWidth: 40),
            child: Text(
              qtyLabel(qty),
              textAlign: TextAlign.center,
              style: czTextStyle(
                size: 12.5,
                weight: t.font.wBold,
                color: fg,
              ).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
            ),
          ),
          button(CzIcons.plus, 'Increase', qty + step),
        ],
      ),
    );
  }
}
