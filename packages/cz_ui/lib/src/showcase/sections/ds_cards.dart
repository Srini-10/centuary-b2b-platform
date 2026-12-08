import 'package:flutter/widgets.dart';

import '../../components/cz_badge.dart';
import '../../components/cz_button.dart';
import '../../components/cz_card.dart';
import '../../components/cz_confirm.dart';
import '../../components/cz_kpi_card.dart';
import '../../components/cz_list_row.dart';
import '../../components/cz_product_image.dart';
import '../../components/cz_sheet.dart';
import '../../components/cz_status_chip.dart';
import '../../components/cz_stepper.dart';
import '../../components/cz_toaster.dart';
import '../../foundations/cz_avatar.dart';
import '../../foundations/cz_icons.g.dart';
import '../../theme/cz_theme.dart';
import '../../theme/cz_tokens.g.dart';
import '../ds_parts.dart';

class DsCards extends StatelessWidget {
  const DsCards({super.key});

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final note = czTextStyle(size: 11.5, weight: 400, color: c.textSoft, height: 1.5);
    final shadow = czShowcaseCardShadow[t.key]!;
    return DsSection(
      number: '06',
      title: 'Cards & surfaces',
      sub: Text.rich(
        TextSpan(
          children: [
            const TextSpan(text: 'Card radius '),
            dsSpecSpan('${dsNum(t.radius.card)}px'),
            const TextSpan(text: ' · padding '),
            dsSpecSpan('${dsNum(t.space.cardPad)}px'),
            const TextSpan(text: ' · shadow '),
            dsSpecSpan(t.dark ? shadow.$2 : shadow.$1),
            const TextSpan(text: ' · sheet radius '),
            dsSpecSpan('${dsNum(t.radius.modal)}px'),
          ],
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: t.space.gap,
        children: [
          const CzKpiCard(
            icon: CzIcons.trendingUp,
            label: 'KPI card',
            value: '₹24,80,000',
            sub: 'White card · red-50 icon square',
          ),
          Align(
            alignment: Alignment.centerLeft,
            child: SizedBox(
              width: 210,
              child: CzCard(
                pad: 10,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const CzProductImage(height: 80),
                    const SizedBox(height: 7),
                    const Wrap(
                      spacing: 4,
                      children: [
                        CzBadge('58"'),
                        CzBadge('Meters', tone: CzBadgeTone.mute),
                      ],
                    ),
                    const SizedBox(height: 5),
                    Text(
                      'Premium Cotton Poplin 40s',
                      style: czTextStyle(size: 12.5, weight: t.font.wBold, color: c.text),
                    ),
                    const SizedBox(height: 7),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          '₹118',
                          style: czTextStyle(size: 14, weight: t.font.wBold, color: c.text),
                        ),
                        CzStepper(compact: true, qty: 0, onChanged: (_) => showCzToast(context, 'Product card ADD')),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ),
          const CzCard(
            pad: 6,
            child: CzListRow(
              leading: CzAvatar('Sri Lakshmi Textiles'),
              title: 'List row',
              sub: 'Avatar · title · meta · right slot',
              trailing: CzStatusChip('Approved', small: true),
              divider: false,
            ),
          ),
          CzCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 10,
              children: [
                Wrap(
                  spacing: 9,
                  runSpacing: 9,
                  children: [
                    CzButton(
                      label: 'Open sheet',
                      size: CzButtonSize.sm,
                      variant: CzButtonVariant.outline,
                      onPressed: () => showCzSheet<void>(
                        context,
                        title: 'Sheet sample',
                        icon: CzIcons.info,
                        builder: (context) => Text(
                          'Radius ${dsNum(context.cz.radius.modal)}px on the top corners, scrim behind, header and footer separated by hairlines.',
                          style: czTextStyle(size: 13, weight: 400, color: context.cz.color.textMid, height: 1.55),
                        ),
                      ),
                    ),
                    CzButton(
                      label: 'Confirm',
                      size: CzButtonSize.sm,
                      variant: CzButtonVariant.outline,
                      onPressed: () async {
                        final ok = await showCzConfirm(
                          context,
                          title: 'Cancel this order?',
                          body: 'ORD-1041 will be cancelled. This cannot be undone.',
                          confirmLabel: 'Cancel order',
                          danger: true,
                        );
                        if (ok && context.mounted) showCzToast(context, 'Order cancelled');
                      },
                    ),
                    CzButton(
                      label: 'Show toast',
                      size: CzButtonSize.sm,
                      variant: CzButtonVariant.outline,
                      onPressed: () => showCzToast(context, 'Toasts confirm every action'),
                    ),
                  ],
                ),
                Text('Phones show modals as bottom sheets; confirmations stay centred.', style: note),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
