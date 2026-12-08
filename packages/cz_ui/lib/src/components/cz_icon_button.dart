import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';

class CzIconButton extends StatelessWidget {
  const CzIconButton({
    super.key,
    required this.icon,
    required this.label,
    required this.onTap,
    this.size = 16,
    this.danger = false,
  });

  final CzIcons icon;
  final String label;
  final VoidCallback? onTap;
  final double size;
  final bool danger;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return CzPressable(
      onTap: onTap,
      label: label,
      builder: (pressed) => AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        width: 44,
        height: 44,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: pressed ? (danger ? c.errorBg : c.bgInset) : const Color(0x00000000),
          borderRadius: BorderRadius.circular(t.radius.button - 2),
        ),
        child: CzIcon(icon, size: size, color: danger ? c.error : c.textMid),
      ),
    );
  }
}
