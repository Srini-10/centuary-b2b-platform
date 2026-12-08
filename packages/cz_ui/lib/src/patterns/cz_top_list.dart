import 'package:flutter/widgets.dart';

import '../components/cz_card.dart';
import '../components/cz_section_title.dart';
import '../theme/cz_theme.dart';

class CzTopItem {
  const CzTopItem(this.title, this.sub, this.value);

  final String title;
  final String sub;
  final String value;
}

// The agent home's "Top customers": ranked rows with a detail line and an amount.
class CzTopList extends StatelessWidget {
  const CzTopList({super.key, required this.title, required this.items});

  final String title;
  final List<CzTopItem> items;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final pad = t.space.cardPad;
    return CzCard(
      pad: 0,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(padding: EdgeInsets.fromLTRB(pad, pad, pad, 2), child: CzSectionTitle(title, flush: true)),
          for (final (index, item) in items.indexed)
            Container(
              padding: EdgeInsets.symmetric(vertical: 9, horizontal: pad),
              decoration: BoxDecoration(
                border: Border(top: BorderSide(color: c.border)),
              ),
              child: Row(
                spacing: 11,
                children: [
                  SizedBox(
                    width: 20,
                    child: Text(
                      '${index + 1}',
                      style: czTextStyle(size: 12, weight: t.font.wBold, color: c.textFaint),
                    ),
                  ),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: czTextStyle(size: 12.5, weight: t.font.wSemi, color: c.text),
                        ),
                        Text(item.sub, style: czTextStyle(size: 10.5, weight: 400, color: c.textSoft)),
                      ],
                    ),
                  ),
                  Text(
                    item.value,
                    style: czTextStyle(
                      size: 13,
                      weight: t.font.wBold,
                      color: c.text,
                    ).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}
