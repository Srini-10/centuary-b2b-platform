import 'package:flutter/widgets.dart';

import '../components/cz_card.dart';
import '../components/cz_section_title.dart';
import '../theme/cz_theme.dart';

class CzRankedItem {
  const CzRankedItem(this.title, this.value);

  final String title;
  final String value;
}

// A numbered top-N card, like the agent's "Top products by metres".
class CzRankedList extends StatelessWidget {
  const CzRankedList({super.key, required this.title, required this.items, required this.empty});

  final String title;
  final List<CzRankedItem> items;
  final String empty;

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
          if (items.isEmpty)
            Padding(
              padding: EdgeInsets.all(pad),
              child: Text(empty, style: czTextStyle(size: 12, weight: 400, color: c.textSoft)),
            ),
          for (final (index, item) in items.indexed)
            Container(
              padding: EdgeInsets.symmetric(vertical: 8, horizontal: pad),
              decoration: BoxDecoration(
                border: Border(top: BorderSide(color: c.border)),
              ),
              child: Row(
                spacing: 10,
                children: [
                  SizedBox(
                    width: 18,
                    child: Text(
                      '${index + 1}',
                      style: czTextStyle(size: 11.5, weight: t.font.wBold, color: c.textFaint),
                    ),
                  ),
                  Expanded(
                    child: Text(
                      item.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: czTextStyle(size: 12.5, weight: 400, color: c.text),
                    ),
                  ),
                  Text(
                    item.value,
                    style: czTextStyle(
                      size: 12,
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
