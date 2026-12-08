import 'package:flutter/widgets.dart';

import '../components/cz_badge.dart';
import '../components/cz_checkbox.dart';
import '../components/cz_date_input.dart';
import '../components/cz_field.dart';
import '../components/cz_notice.dart';
import '../foundations/cz_dashed_rule.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';

// Ready delivery by default; the checkbox turns it into a forward booking with a dispatch date and a price-lock note.
class CzDeliveryOptions extends StatelessWidget {
  const CzDeliveryOptions({
    super.key,
    required this.scheduled,
    required this.date,
    required this.onScheduled,
    required this.onDate,
    required this.lockNote,
    this.dateError,
  });

  final bool scheduled;
  final String date;
  final ValueChanged<bool> onScheduled;
  final ValueChanged<String> onDate;
  final String lockNote;
  final String? dateError;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
      decoration: BoxDecoration(
        color: c.bgSubtle,
        border: Border.all(color: c.border),
        borderRadius: BorderRadius.circular(t.radius.input),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            spacing: 10,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Ready delivery',
                      style: czTextStyle(size: 12.5, weight: t.font.wBold, color: c.text),
                    ),
                    Text(
                      'Dispatch as soon as the order is approved',
                      style: czTextStyle(size: 11, weight: 400, color: c.textSoft),
                    ),
                  ],
                ),
              ),
              if (!scheduled) const CzBadge('Default', tone: CzBadgeTone.ok),
            ],
          ),
          const SizedBox(height: 10),
          const CzDashedRule(),
          const SizedBox(height: 10),
          CzCheckbox(
            on: scheduled,
            label: 'Schedule delivery for a later date (forward booking)',
            onChanged: onScheduled,
          ),
          if (scheduled) ...[
            const SizedBox(height: 10),
            CzField(
              label: 'Scheduled dispatch date',
              required: true,
              error: dateError,
              child: CzDateInput(value: date, onChanged: onDate),
            ),
            const SizedBox(height: 8),
            CzNotice(lockNote, icon: CzIcons.lock, small: true),
          ],
        ],
      ),
    );
  }
}
