import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

// A strip under the header that takes the header's colour on solid (Modern) headers, like the catalogue's search block.
class CzHeaderBand extends StatelessWidget {
  const CzHeaderBand({super.key, required this.child, required this.padding, this.solidPadding, this.shadow = false});

  final Widget child;
  final EdgeInsets padding;
  final EdgeInsets? solidPadding;
  final bool shadow;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final solid = t.misc.headerStyle == CzHeaderStyle.solid;
    return Container(
      padding: solid ? (solidPadding ?? padding) : padding,
      decoration: BoxDecoration(
        color: solid ? t.color.headerBg : null,
        boxShadow: solid && shadow ? t.shadow.header : null,
      ),
      child: child,
    );
  }
}
