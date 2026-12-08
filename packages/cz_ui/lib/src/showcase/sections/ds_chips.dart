import 'package:flutter/widgets.dart';

import '../../components/cz_badge.dart';
import '../../components/cz_card.dart';
import '../../components/cz_reminder_pill.dart';
import '../../components/cz_section_title.dart';
import '../../components/cz_status_chip.dart';
import '../../theme/cz_theme.dart';
import '../../theme/cz_tokens.g.dart';
import '../ds_parts.dart';

class DsChips extends StatelessWidget {
  const DsChips({super.key, required this.orderLifecycle, required this.orderBranches});

  final List<String> orderLifecycle;
  final List<String> orderBranches;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    Widget heading(String title) => Padding(
      padding: EdgeInsets.fromLTRB(t.space.cardPad, t.space.cardPad, t.space.cardPad, 4),
      child: CzSectionTitle(title),
    );
    Widget row(CzStatusKind kind, String state, [Widget? extra]) {
      final style = czStatus[kind.name]![state]!;
      return Container(
        padding: EdgeInsets.symmetric(vertical: 7, horizontal: t.space.cardPad),
        decoration: BoxDecoration(
          border: Border(top: BorderSide(color: c.border)),
        ),
        child: Row(
          spacing: 12,
          children: [
            CzStatusChip(state, kind: kind),
            Expanded(
              child: Wrap(
                alignment: WrapAlignment.end,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 12,
                runSpacing: 4,
                children: [
                  DsSpec(dsHex((t.dark ? style.dark : style.light).fg)),
                  DsSpec(dsIconName(style.icon)),
                  ?extra,
                ],
              ),
            ),
          ],
        ),
      );
    }

    return DsSection(
      number: '07',
      title: 'Status chips',
      sub: const Text(
        'One state → one color + one icon, identical across Admin, Agent and Customer in both themes. An order starts at Pending Approval, is packed against a slip, invoiced from that slip, and becomes Dispatched when the accountant enters the LR number in Tally.',
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: t.space.gap,
        children: [
          CzCard(
            pad: 0,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                heading('Order lifecycle (Normal + Proforma + branches)'),
                for (final state in orderLifecycle)
                  row(
                    CzStatusKind.order,
                    state,
                    orderBranches.contains(state)
                        ? const CzBadge('branch', tone: CzBadgeTone.mute)
                        : state == 'Payment Confirmed'
                        ? const CzBadge('proforma only', tone: CzBadgeTone.ok)
                        : null,
                  ),
              ],
            ),
          ),
          CzCard(
            pad: 0,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                heading('Payment status'),
                for (final state in czStatus['pay']!.keys) row(CzStatusKind.pay, state),
                heading('Sample request status'),
                for (final state in czStatus['sample']!.keys) row(CzStatusKind.sample, state),
                heading('Payment reminder pill'),
                Padding(
                  padding: EdgeInsets.fromLTRB(t.space.cardPad, 0, t.space.cardPad, t.space.cardPad),
                  child: const Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      CzReminderPill(tone: CzReminderTone.ok, text: '12 days left'),
                      CzReminderPill(tone: CzReminderTone.soon, text: '2 days left'),
                      CzReminderPill(tone: CzReminderTone.urgent, text: 'Due today'),
                      CzReminderPill(tone: CzReminderTone.overdue, text: '5 days overdue'),
                    ],
                  ),
                ),
                Padding(
                  padding: EdgeInsets.fromLTRB(t.space.cardPad, 0, t.space.cardPad, t.space.cardPad),
                  child: Text(
                    'Payments happen outside the platform; these chips only reflect Admin-verified status. The reminder pill counts down from the Admin-configured credit period.',
                    style: czTextStyle(size: 11.5, weight: 400, color: c.textSoft, height: 1.5),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
