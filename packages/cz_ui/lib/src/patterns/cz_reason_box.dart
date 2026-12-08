import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

enum CzReasonTone { rejected, hold }

// Why the office rejected or held an order, in the state's own colours.
class CzReasonBox extends StatelessWidget {
  const CzReasonBox({super.key, required this.tone, required this.label, required this.reason});

  final CzReasonTone tone;
  final String label;
  final String reason;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final hold = czStatus['order']!['On Hold']!;
    final (bg, fg) = switch (tone) {
      CzReasonTone.rejected => (c.errorBg, c.error),
      CzReasonTone.hold => t.dark ? (hold.dark.bg, hold.dark.fg) : (hold.light.bg, hold.light.fg),
    };
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 12),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(t.radius.input)),
      child: Text.rich(
        TextSpan(
          children: [
            TextSpan(
              text: label,
              style: TextStyle(fontVariations: [FontVariation.weight(t.font.wBold.toDouble())]),
            ),
            TextSpan(text: ' $reason'),
          ],
        ),
        style: czTextStyle(size: 12.5, weight: 400, color: fg, height: 1.5),
      ),
    );
  }
}
