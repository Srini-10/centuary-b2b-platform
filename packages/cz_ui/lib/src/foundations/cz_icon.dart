import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';
import 'cz_icons.g.dart';

// Lucide strokes available as fonts: regular 2, bold 2.5 (prototype 2.2–2.6), heavy 3 (prototype 3–3.2).
enum CzStroke { regular, bold, heavy }

enum CzIconTone { faint, soft, mid, primary, info }

class CzIcon extends StatelessWidget {
  const CzIcon(this.icon, {super.key, this.size = 18, this.color, this.tone, this.stroke = CzStroke.regular});

  final CzIcons icon;
  final double size;
  final Color? color;
  final CzIconTone? tone;
  final CzStroke stroke;

  @override
  Widget build(BuildContext context) {
    final data = switch (stroke) {
      CzStroke.regular => icon.regular,
      CzStroke.bold => icon.bold,
      CzStroke.heavy => icon.heavy,
    };
    return Icon(data, size: size, color: tone == null ? color : _toned(context, tone!));
  }

  static Color _toned(BuildContext context, CzIconTone tone) {
    final c = context.cz.color;
    return switch (tone) {
      CzIconTone.faint => c.textFaint,
      CzIconTone.soft => c.textSoft,
      CzIconTone.mid => c.textMid,
      CzIconTone.primary => c.primary,
      CzIconTone.info => c.info,
    };
  }
}
