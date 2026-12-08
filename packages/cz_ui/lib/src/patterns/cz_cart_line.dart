import 'package:flutter/widgets.dart';

import '../components/cz_card.dart';
import '../components/cz_icon_button.dart';
import '../components/cz_product_image.dart';
import '../components/cz_stepper.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';

// One cart line: thumbnail, name with the quantity and remove buttons, the variant and cut line, a stepper and the line value.
class CzCartLine extends StatelessWidget {
  const CzCartLine({
    super.key,
    required this.name,
    required this.detail,
    required this.qty,
    required this.amount,
    required this.onStep,
    required this.onEdit,
    required this.onRemove,
    this.imageUrl,
  });

  final String name;
  final String detail;
  final num qty;
  final String amount;
  final ValueChanged<num> onStep;
  final VoidCallback onEdit;
  final VoidCallback onRemove;
  final String? imageUrl;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return CzCard(
      pad: 12,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 10,
        children: [
          CzProductImage(height: 56, width: 56, url: imageUrl),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 6,
                  children: [
                    Expanded(
                      child: Text(
                        name,
                        style: czTextStyle(size: 13, weight: t.font.wBold, color: c.text, height: 1.3),
                      ),
                    ),
                    CzIconButton(icon: CzIcons.ruler, label: 'Edit quantity', onTap: onEdit),
                    CzIconButton(icon: CzIcons.trash2, label: 'Remove line', danger: true, onTap: onRemove),
                  ],
                ),
                Text(detail, style: czTextStyle(size: 10.5, weight: 400, color: c.textSoft)),
                const SizedBox(height: 8),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  spacing: 8,
                  children: [
                    CzStepper(qty: qty, onChanged: onStep),
                    // Lakh-rupee amounts beside the stepper shrink a little on 320 dp phones instead of overflowing.
                    Flexible(
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerRight,
                        child: Text(
                          amount,
                          style: czTextStyle(
                            size: 13,
                            weight: t.font.wBold,
                            color: c.text,
                          ).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
