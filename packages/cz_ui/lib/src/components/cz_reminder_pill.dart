import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';

enum CzReminderTone { overdue, urgent, soon, ok }

class CzReminderPill extends StatelessWidget {
  const CzReminderPill({super.key, required this.tone, required this.text, this.small = false});

  final CzReminderTone tone;
  final String text;
  final bool small;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final (fg, bg, icon) = switch (tone) {
      CzReminderTone.overdue => (c.error, c.errorBg, CzIcons.alertTriangle),
      CzReminderTone.urgent => (c.error, c.errorBg, CzIcons.alarmClock),
      CzReminderTone.soon => (c.pending, c.pendingBg, CzIcons.clock4),
      CzReminderTone.ok => (c.info, c.infoBg, CzIcons.calendarClock),
    };
    return Container(
      padding: EdgeInsets.symmetric(vertical: small ? 2 : 3, horizontal: small ? 8 : 10),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(999)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 5,
        children: [
          CzIcon(icon, size: small ? 11 : 12, color: fg, stroke: CzStroke.bold),
          Text(
            text,
            maxLines: 1,
            style: czTextStyle(size: small ? 10.5 : 11.5, weight: t.font.wBold, color: fg),
          ),
        ],
      ),
    );
  }
}
