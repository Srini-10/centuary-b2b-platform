import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';

// Page paddings in theme spacing, for screens that tune the prototype's per-screen list padding.
abstract final class CzInsets {
  static const none = EdgeInsets.zero;

  static EdgeInsets page(BuildContext context, {double top = 12, double? bottom}) {
    final t = context.cz;
    final side = t.space.pagePad - 6;
    return EdgeInsets.fromLTRB(side, top, side, bottom ?? t.space.pagePad);
  }
}
