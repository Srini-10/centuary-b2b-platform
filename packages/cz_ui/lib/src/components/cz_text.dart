import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';

enum CzTextTone { text, mid, soft, faint, primary, success, error }

// The prototype's small copy (notes, sub-lines, figures) on the type scale and colour tokens.
class CzText extends StatelessWidget {
  const CzText(
    this.text, {
    super.key,
    this.size = 13,
    this.tone = CzTextTone.text,
    this.weight = 400,
    this.numeric = false,
    this.height,
    this.maxLines,
    this.mono = false,
    this.align,
  });

  final String text;
  final double size;
  final CzTextTone tone;
  final int weight;
  final bool numeric;
  final double? height;
  final int? maxLines;
  final bool mono;
  final TextAlign? align;

  @override
  Widget build(BuildContext context) {
    final c = context.cz.color;
    final color = switch (tone) {
      CzTextTone.text => c.text,
      CzTextTone.mid => c.textMid,
      CzTextTone.soft => c.textSoft,
      CzTextTone.faint => c.textFaint,
      CzTextTone.primary => c.primary,
      CzTextTone.success => c.success,
      CzTextTone.error => c.error,
    };
    final style = mono
        ? czMonoStyle(size: size, color: color).copyWith(fontWeight: FontWeight.values[(weight ~/ 100).clamp(1, 9) - 1])
        : czTextStyle(size: size, weight: weight, color: color, height: height);
    return Text(
      text,
      maxLines: maxLines,
      textAlign: align,
      overflow: maxLines == null ? null : TextOverflow.ellipsis,
      style: style.copyWith(fontFeatures: numeric ? const [FontFeature.tabularFigures()] : null),
    );
  }
}
