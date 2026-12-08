import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';

class CzCard extends StatelessWidget {
  const CzCard({super.key, required this.child, this.pad, this.roomy = false, this.accent = false, this.onTap});

  final Widget child;
  final double? pad;
  final bool roomy;
  // A brand border that asks for attention, like "Ordering for" before a customer is chosen.
  final bool accent;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final card = Container(
      padding: EdgeInsets.all(pad ?? t.space.cardPad + (roomy ? 6 : 0)),
      decoration: BoxDecoration(
        color: t.color.bgSurface,
        border: Border.all(color: accent ? t.color.primary : t.color.border),
        borderRadius: BorderRadius.circular(t.radius.card),
        boxShadow: t.shadow.card,
      ),
      child: child,
    );
    return onTap == null ? card : GestureDetector(behavior: HitTestBehavior.opaque, onTap: onTap, child: card);
  }
}
