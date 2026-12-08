import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';
import 'cz_stack.dart';

class CzPage extends StatelessWidget {
  const CzPage({super.key, this.gap = 12, this.padding, this.refreshable = false, required this.children});

  final double gap;
  final EdgeInsets? padding;
  // Pull-to-refresh needs the page to scroll even when it is shorter than the screen.
  final bool refreshable;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: padding ?? EdgeInsets.all(context.cz.space.pagePad - 6),
      physics: refreshable ? const AlwaysScrollableScrollPhysics() : null,
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      child: CzStack(gap: gap, children: children),
    );
  }
}
