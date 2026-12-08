import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';

// A small note with a leading icon and no panel, like the cart's "No payment is collected in the app".
class CzIconNote extends StatelessWidget {
  const CzIconNote(this.text, {super.key, required this.icon});

  final String text;
  final CzIcons icon;

  @override
  Widget build(BuildContext context) {
    final c = context.cz.color;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 6,
      children: [
        Padding(
          padding: const EdgeInsets.only(top: 1),
          child: CzIcon(icon, size: 13, color: c.textSoft),
        ),
        Expanded(
          child: Text(text, style: czTextStyle(size: 11, weight: 400, color: c.textSoft, height: 1.5)),
        ),
      ],
    );
  }
}
