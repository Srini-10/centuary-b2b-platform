import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';

// A solid hairline between sections of a card.
class CzRule extends StatelessWidget {
  const CzRule({super.key});

  @override
  Widget build(BuildContext context) => Container(height: 1, color: context.cz.color.border);
}
