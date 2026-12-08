import 'package:flutter/widgets.dart';

import '../../components/cz_button.dart';
import '../../components/cz_card.dart';
import '../../components/cz_empty_state.dart';
import '../../components/cz_section_title.dart';
import '../../components/cz_toaster.dart';
import '../../foundations/cz_icons.g.dart';
import '../../foundations/cz_woven_motif.dart';
import '../../patterns/cz_promo_banner.dart';
import '../../patterns/cz_qty_panel.dart';
import '../../theme/cz_theme.dart';
import '../../theme/cz_tokens.g.dart';
import '../ds_parts.dart';

class DsExtras extends StatelessWidget {
  const DsExtras({super.key});

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final note = czTextStyle(size: 11.5, weight: 400, color: c.textSoft, height: 1.5);
    final dark = CzTokens.professionalDark.color;
    return DsSection(
      number: '10',
      title: 'Extras',
      sub: const Text('Theme signatures, the quantity sheet and the shared empty-state pattern.'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: t.space.gap,
        children: [
          CzCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const CzSectionTitle('Woven divider — Professional'),
                const Padding(padding: EdgeInsets.only(top: 8, bottom: 10), child: CzWovenMotif(sample: true)),
                Text(
                  'A warp-and-weft hairline used on login screens. Subtle nod to the loom; never louder than 60% opacity.',
                  style: note,
                ),
              ],
            ),
          ),
          CzCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const CzSectionTitle('Promo banner — Modern'),
                const CzPromoBanner(compact: true, eyebrow: 'VOLUME OFFER', title: 'Save up to 5% above ₹2.5L'),
                const SizedBox(height: 10),
                Text(
                  'Customer-home only. Brand red gradient, ${dsNum(CzTokens.modernLight.radius.card)}px radius, soft red shadow.',
                  style: note,
                ),
              ],
            ),
          ),
          CzCard(
            pad: 0,
            child: CzEmptyState(
              icon: CzIcons.search,
              title: 'Empty-state pattern',
              body: 'Icon in an inset tile, one-line title, short help text, and always an action to recover.',
              action: CzButton(
                label: 'Clear filters',
                size: CzButtonSize.sm,
                variant: CzButtonVariant.outline,
                onPressed: () => showCzToast(context, 'Filters cleared (sample)'),
              ),
            ),
          ),
          CzCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const CzSectionTitle('Dark mode'),
                Text(
                  'A light-surface swap layered on top of either theme — same components, same radii and spacing, dark neutrals + a brightened accent red for contrast. Switch it from Appearance.',
                  style: note.copyWith(height: 1.6),
                ),
                const SizedBox(height: 10),
                Row(
                  spacing: 8,
                  children: [
                    for (final (fill, line) in [
                      (dark.bgSurface, dark.border),
                      (dark.bgSubtle, dark.border),
                      (czBrand[700]!, czBrand[700]!),
                    ])
                      Container(
                        width: 26,
                        height: 26,
                        decoration: BoxDecoration(
                          color: fill,
                          borderRadius: BorderRadius.circular(7),
                          border: Border.all(color: line),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
          CzCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const CzSectionTitle('Quantity sheet — by metre or by cut'),
                Text(
                  'Customers and agents set order quantity either directly in metres, or as Tan × Cut piece — the sheet computes the metres live and shows the cut instruction the mill will follow.',
                  style: note.copyWith(height: 1.6),
                ),
                const SizedBox(height: 10),
                CzButton(
                  label: 'Preview sheet',
                  size: CzButtonSize.sm,
                  variant: CzButtonVariant.outline,
                  icon: CzIcons.ruler,
                  onPressed: () async {
                    final value = await showCzQtySheet(
                      context,
                      ctaLabel: 'Set quantity',
                      product: const CzQtyProduct(
                        name: 'Premium Cotton Poplin 40s',
                        price: 118,
                        kilograms: false,
                        shortNo: 'CP-40-PRM',
                      ),
                    );
                    if (value != null && context.mounted) showCzToast(context, 'Quantity set');
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
