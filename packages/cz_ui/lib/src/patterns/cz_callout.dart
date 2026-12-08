import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';

enum CzCalloutTone { info, success, pending, error, mute }

// The prototype's inline notice: subtle panel, coloured icon, small copy. Compact is the agent's customer-list note.
class CzCallout extends StatelessWidget {
  const CzCallout(this.text, {super.key, required this.icon, this.tone = CzCalloutTone.info, this.compact = false});

  final String text;
  final CzIcons icon;
  final CzCalloutTone tone;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final iconColor = switch (tone) {
      CzCalloutTone.info => c.info,
      CzCalloutTone.success => c.success,
      CzCalloutTone.pending => c.pending,
      CzCalloutTone.error => c.error,
      CzCalloutTone.mute => c.textSoft,
    };
    return Container(
      padding: compact
          ? const EdgeInsets.symmetric(vertical: 8, horizontal: 11)
          : const EdgeInsets.symmetric(vertical: 9, horizontal: 12),
      decoration: BoxDecoration(
        color: c.bgSubtle,
        border: Border.all(color: c.border),
        borderRadius: BorderRadius.circular(t.radius.input),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: compact ? 7 : 8,
        children: [
          Padding(
            padding: const EdgeInsets.only(top: 1),
            child: CzIcon(icon, size: compact ? 13 : 14, color: iconColor),
          ),
          Expanded(
            child: Text(
              text,
              style: czTextStyle(size: 11.5, weight: 400, color: compact ? c.textSoft : c.textMid, height: 1.5),
            ),
          ),
        ],
      ),
    );
  }
}
