import 'package:flutter/material.dart';

import '../components/cz_segmented_control.dart';
import '../foundations/cz_stack.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzThemeSwitcher extends StatelessWidget {
  const CzThemeSwitcher({
    super.key,
    required this.theme,
    required this.mode,
    required this.onTheme,
    required this.onMode,
  });

  final CzThemeKey theme;
  final ThemeMode mode;
  final ValueChanged<CzThemeKey> onTheme;
  final ValueChanged<ThemeMode> onMode;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    return CzStack(
      gap: 6,
      children: [
        Text(
          'APPEARANCE',
          style: czTextStyle(size: 10, weight: t.font.wBold, color: t.color.textFaint, letterSpacing: 0.8),
        ),

        CzSegmentedControl(
          expand: true,
          value: mode,
          onChanged: onMode,
          segments: const [
            CzSegment(ThemeMode.light, 'Light'),
            CzSegment(ThemeMode.dark, 'Dark'),
            CzSegment(ThemeMode.system, 'System'),
          ],
        ),
      ],
    );
  }
}
