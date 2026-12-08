import 'package:flutter/widgets.dart';

import '../../components/cz_card.dart';
import '../../foundations/cz_icon.dart';
import '../../theme/cz_theme.dart';
import '../../theme/cz_tokens.g.dart';
import '../ds_parts.dart';

class DsIcons extends StatelessWidget {
  const DsIcons({super.key});

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return DsSection(
      number: '08',
      title: 'Icons',
      sub: Text.rich(
        TextSpan(
          children: [
            const TextSpan(text: 'lucide, stroke 2. Sizing rule: '),
            dsSpecSpan('14–16px inside buttons'),
            const TextSpan(text: ' '),
            dsSpecSpan('18px default'),
            const TextSpan(text: ' '),
            dsSpecSpan('21px tab bar'),
            const TextSpan(text: '.'),
          ],
        ),
      ),
      child: CzCard(
        child: LayoutBuilder(
          builder: (context, box) {
            final columns = ((box.maxWidth + 8) / (104 + 8)).floor().clamp(1, 12);
            final width = (box.maxWidth - 8 * (columns - 1)) / columns;
            return Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final icon in czShowcaseIcons)
                  Container(
                    width: width,
                    padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 4),
                    decoration: BoxDecoration(
                      color: c.bgSubtle,
                      borderRadius: BorderRadius.circular(t.radius.input),
                      border: Border.all(color: c.border),
                    ),
                    child: Column(
                      spacing: 6,
                      children: [
                        CzIcon(icon, size: 19, color: c.textMid),
                        Text(
                          dsIconName(icon),
                          textAlign: TextAlign.center,
                          style: czMonoStyle(size: 9.5, color: c.textSoft),
                        ),
                      ],
                    ),
                  ),
              ],
            );
          },
        ),
      ),
    );
  }
}
