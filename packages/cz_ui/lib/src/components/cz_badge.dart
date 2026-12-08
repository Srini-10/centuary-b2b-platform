import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';

enum CzBadgeTone { brand, solid, ok, warn, info, err, mute }

class CzBadge extends StatelessWidget {
  const CzBadge(this.text, {super.key, this.tone = CzBadgeTone.brand, this.large = false});

  final String text;
  final CzBadgeTone tone;
  // The roomier chips that list the accepted payment methods.
  final bool large;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final (bg, fg) = switch (tone) {
      CzBadgeTone.brand => (c.primarySoft, c.brandText),
      CzBadgeTone.solid => (c.primary, c.onPrimary),
      CzBadgeTone.ok => (c.successBg, c.success),
      CzBadgeTone.warn => (c.pendingBg, c.pending),
      CzBadgeTone.info => (c.infoBg, c.info),
      CzBadgeTone.err => (c.errorBg, c.error),
      CzBadgeTone.mute => (c.bgInset, c.textMid),
    };
    return Container(
      padding: large
          ? const EdgeInsets.symmetric(vertical: 5, horizontal: 11)
          : const EdgeInsets.symmetric(vertical: 2, horizontal: 9),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(999)),
      child: Text(
        text,
        maxLines: 1,
        style: czTextStyle(size: large ? 11.5 : 10.5, weight: t.font.wBold, color: fg),
      ),
    );
  }
}
