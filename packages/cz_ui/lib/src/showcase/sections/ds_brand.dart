import 'package:flutter/widgets.dart';

import '../../components/cz_card.dart';
import '../../foundations/cz_logo.dart';
import '../../theme/cz_theme.dart';
import '../ds_parts.dart';

class DsBrand extends StatelessWidget {
  const DsBrand({super.key});

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final bold = TextStyle(fontVariations: [FontVariation.weight(t.font.wBold.toDouble())]);
    return DsSection(
      number: '01',
      title: 'Brand',
      sub: Text.rich(
        TextSpan(
          children: [
            const TextSpan(
              text: 'The official Centuary mark — red rounded square, white Atlas figure carrying the CENTUARY globe — rendered by the shared ',
            ),
            TextSpan(text: 'CzLogo', style: bold),
            const TextSpan(text: ' widget. '),
            TextSpan(text: 'Centuary Red ${dsHex(c.primary)}', style: bold),
            const TextSpan(text: ' is the primary color of the entire platform in both themes.'),
          ],
        ),
      ),
      child: CzCard(
        child: Wrap(
          spacing: 34,
          runSpacing: 18,
          crossAxisAlignment: WrapCrossAlignment.end,
          children: [
            const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 8,
              children: [CzLogo(size: 64), DsSpec('64 px · login screens')],
            ),
            const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 8,
              children: [CzLogo(size: 30), DsSpec('30 px tile · mobile headers')],
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 8,
              children: [
                DsSwatch(color: c.primary, name: 'Centuary Red — primary', big: true),
                Text(
                  'Primary buttons, active tabs, key figures. Destructive actions use the deeper ${dsHex(c.error)} so errors never masquerade as brand.',
                  style: czTextStyle(size: 11.5, weight: 400, color: c.textSoft, height: 1.55),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
