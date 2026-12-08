import 'package:flutter/widgets.dart';

import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzToggle extends StatelessWidget {
  const CzToggle({super.key, required this.on, required this.onChanged, required this.label});

  final bool on;
  final ValueChanged<bool>? onChanged;
  final String label;

  @override
  Widget build(BuildContext context) {
    final c = context.cz.color;
    final enabled = onChanged != null;
    return CzPressable(
      onTap: enabled ? () => onChanged!(!on) : null,
      label: label,
      checked: on,
      builder: (_) => Opacity(
        opacity: enabled ? 1 : 0.5,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 150),
          width: 48,
          height: 28,
          padding: const EdgeInsets.all(2),
          alignment: on ? Alignment.centerRight : Alignment.centerLeft,
          decoration: BoxDecoration(color: on ? c.primary : c.borderStrong, borderRadius: BorderRadius.circular(999)),
          child: Container(
            width: 24,
            height: 24,
            decoration: const BoxDecoration(
              color: CzExtra.white,
              shape: BoxShape.circle,
              boxShadow: CzExtra.shadowToggleKnob,
            ),
          ),
        ),
      ),
    );
  }
}
