import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';
import 'cz_dashed.dart';

// A dashed hairline between parts of a card.
class CzDashedRule extends StatelessWidget {
  const CzDashedRule({super.key});

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 1,
    width: double.infinity,
    child: CustomPaint(painter: CzDashedPainter(color: context.cz.color.border, line: true)),
  );
}
