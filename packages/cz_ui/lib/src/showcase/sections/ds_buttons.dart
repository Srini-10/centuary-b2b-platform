import 'package:flutter/widgets.dart';

import '../../components/cz_button.dart';
import '../../components/cz_card.dart';
import '../../components/cz_icon_button.dart';
import '../../components/cz_stepper.dart';
import '../../components/cz_toaster.dart';
import '../../foundations/cz_icons.g.dart';
import '../../theme/cz_theme.dart';
import '../../theme/cz_tokens.g.dart';
import '../ds_parts.dart';

class DsButtons extends StatefulWidget {
  const DsButtons({super.key});

  @override
  State<DsButtons> createState() => _DsButtonsState();
}

class _DsButtonsState extends State<DsButtons> {
  num _qty = 0;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    void toast(String message, [CzToastTone tone = CzToastTone.ok]) => showCzToast(context, message, tone: tone);
    return DsSection(
      number: '04',
      title: 'Buttons',
      sub: Text.rich(
        TextSpan(
          children: [
            const TextSpan(text: 'Radius '),
            dsSpecSpan('${dsNum(t.radius.button)}px'),
            const TextSpan(text: ' · touch heights '),
            dsSpecSpan('38 / 44 / 46 px'),
            TextSpan(
              text:
                  ' · primary rests on ${dsHex(t.color.primary)}, presses ${dsHex(t.key == CzThemeKey.modern ? t.color.primaryDown : t.color.primaryHover)}.',
            ),
          ],
        ),
      ),
      child: CzCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 16,
          children: [
            Wrap(
              spacing: 10,
              runSpacing: 10,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                CzButton(label: 'Primary', onPressed: () => toast('Primary action')),
                CzButton(
                  label: 'Secondary',
                  variant: CzButtonVariant.secondary,
                  onPressed: () => toast('Secondary action'),
                ),
                CzButton(label: 'Outline', variant: CzButtonVariant.outline, onPressed: () => toast('Outline action')),
                CzButton(label: 'Ghost', variant: CzButtonVariant.ghost, onPressed: () => toast('Ghost action')),
                CzButton(
                  label: 'Destructive',
                  icon: CzIcons.trash2,
                  variant: CzButtonVariant.destructive,
                  onPressed: () => toast('Careful — destructive', CzToastTone.err),
                ),
                const CzButton(label: 'Disabled'),
                CzIconButton(icon: CzIcons.pencil, label: 'Icon-only', onTap: () => toast('Icon-only button')),
              ],
            ),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                CzButton(label: 'Small', size: CzButtonSize.sm, icon: CzIcons.plus, onPressed: () => toast('Small')),
                CzButton(label: 'Medium', icon: CzIcons.plus, onPressed: () => toast('Medium')),
                CzButton(label: 'Large', size: CzButtonSize.lg, icon: CzIcons.plus, onPressed: () => toast('Large')),
                Padding(
                  padding: const EdgeInsets.only(left: 8),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    spacing: 9,
                    children: [
                      CzStepper(compact: true, qty: _qty, onChanged: (q) => setState(() => _qty = q < 50 ? 0 : q)),
                      const Flexible(
                        child: DsSpec(
                          '"ADD" → stepper — Modern: white ADD with red border, becomes a solid red stepper once added',
                          wrap: true,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
