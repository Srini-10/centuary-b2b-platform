import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';

// The centred confirmation after placing an order or sending a request.
class CzSuccessState extends StatelessWidget {
  const CzSuccessState({
    super.key,
    required this.title,
    required this.children,
    required this.actions,
    this.actionsGap = 10,
  });

  final String title;
  final List<Widget> children;
  final List<Widget> actions;
  final double actionsGap;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          spacing: 10,
          children: [
            Container(
              width: 74,
              height: 74,
              decoration: BoxDecoration(color: c.successBg, shape: BoxShape.circle),
              child: Center(child: CzIcon(CzIcons.checkCircle2, size: 36, color: c.success)),
            ),
            Text(
              title,
              style: czTextStyle(size: t.typography.h1.size, weight: t.typography.h1.weight, color: c.text),
            ),
            ...children,
            Padding(
              padding: EdgeInsets.only(top: actionsGap),
              child: Row(mainAxisSize: MainAxisSize.min, spacing: 9, children: actions),
            ),
          ],
        ),
      ),
    );
  }
}
