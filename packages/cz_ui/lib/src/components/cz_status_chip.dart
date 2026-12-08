import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

enum CzStatusKind { order, pay, sample, pricelist }

class CzStatusChip extends StatelessWidget {
  const CzStatusChip(this.state, {super.key, this.kind = CzStatusKind.order, this.small = false});

  final String state;
  final CzStatusKind kind;
  final bool small;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final style = czStatus[kind.name]?[state];
    if (style == null) return const SizedBox.shrink();
    final colors = t.dark ? style.dark : style.light;
    final size = small ? 10.5 : 11.5;
    return Container(
      // The prototype's 1.6 line box, set on the chip because Flutter rounds text lines to whole pixels; it grows with the
      // user's text size so descenders aren't cut.
      height: MediaQuery.textScalerOf(context).scale(size) * 1.6 + (small ? 4 : 6),
      padding: EdgeInsets.symmetric(vertical: small ? 2 : 3, horizontal: small ? 8 : 10),
      decoration: BoxDecoration(color: colors.bg, borderRadius: BorderRadius.circular(999)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 5,
        children: [
          CzIcon(style.icon, size: small ? 11 : 12, color: colors.fg, stroke: CzStroke.bold),
          Text(
            state,
            maxLines: 1,
            style: czTextStyle(size: size, weight: t.font.wSemi, color: colors.fg, height: 1.6),
          ),
        ],
      ),
    );
  }
}
