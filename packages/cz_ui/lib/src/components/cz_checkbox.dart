import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzCheckbox extends StatelessWidget {
  const CzCheckbox({super.key, required this.on, required this.onChanged, this.label});

  final bool on;
  final ValueChanged<bool> onChanged;
  final String? label;

  @override
  Widget build(BuildContext context) {
    final c = context.cz.color;
    return CzPressable(
      onTap: () => onChanged(!on),
      label: label,
      checked: on,
      builder: (_) => ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 40),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          spacing: 9,
          children: [
            Container(
              width: 22,
              height: 22,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: on ? c.primary : c.bgSurface,
                borderRadius: BorderRadius.circular(5),
                border: Border.all(color: on ? c.primary : c.borderStrong, width: 1.5),
              ),
              child: on ? const CzIcon(CzIcons.check, size: 12, color: CzExtra.white, stroke: CzStroke.heavy) : null,
            ),
            if (label case final label?)
              Flexible(
                child: Text(label, style: czTextStyle(size: 13, weight: 400, color: c.text)),
              ),
          ],
        ),
      ),
    );
  }
}
