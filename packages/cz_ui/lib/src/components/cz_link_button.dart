import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

// The quiet "All products ›" beside a section title; Modern shows it in brand red.
class CzLinkButton extends StatelessWidget {
  const CzLinkButton({super.key, required this.label, required this.onTap});

  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final modern = t.key == CzThemeKey.modern;
    final fg = modern ? c.primary : c.textMid;
    return CzPressable(
      onTap: onTap,
      label: label,
      builder: (pressed) => Container(
        height: 38,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: pressed ? c.bgInset : null,
          borderRadius: BorderRadius.circular(t.radius.button),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          spacing: 7,
          children: [
            Text(
              label,
              style: czTextStyle(size: 12, weight: modern ? t.font.wBold : t.font.wSemi, color: fg),
            ),
            CzIcon(CzIcons.chevronRight, size: 14, color: fg),
          ],
        ),
      ),
    );
  }
}
