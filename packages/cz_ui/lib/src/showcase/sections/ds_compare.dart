import 'package:flutter/widgets.dart';

import '../../components/cz_card.dart';
import '../../theme/cz_theme.dart';
import '../../theme/cz_tokens.g.dart';
import '../ds_parts.dart';

class DsCompare extends StatelessWidget {
  const DsCompare({super.key});

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final border = Border(bottom: BorderSide(color: c.border));
    // Cells sit on the inherited 16px Inter line, as the prototype's table cells do.
    final strut = StrutStyle(fontFamily: czFontFamily, fontSize: 16, height: czNormalHeight(16));
    Widget value(CzTokenRow row, String v) => switch (row.kind) {
      CzTokenKind.color => Padding(
        padding: const EdgeInsets.only(top: 1, bottom: 4),
        child: Row(
          spacing: 7,
          children: [
            Container(
              width: 15,
              height: 15,
              decoration: BoxDecoration(
                color: Color(int.parse('FF${v.substring(1)}', radix: 16)),
                borderRadius: BorderRadius.circular(4),
                border: Border.all(color: c.border),
              ),
            ),
            Text(v, style: czMonoStyle(size: 11, color: c.text)),
          ],
        ),
      ),
      CzTokenKind.font => Text(
        v,
        strutStyle: strut,
        style: czTextStyle(size: 11.5, weight: 400, color: c.text),
      ),
      _ => Text(
        v,
        strutStyle: strut,
        style: czMonoStyle(size: 11, color: c.text),
      ),
    };
    // The widths the prototype's auto table layout resolves at its 640px minimum.
    const widths = [151.3, 244.35, 244.35];
    Widget cell(Widget child, {required double width, Color? color}) => Container(
      width: width,
      padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 16),
      alignment: Alignment.centerLeft,
      decoration: BoxDecoration(color: color, border: border),
      child: child,
    );
    final rows = <Widget>[
      Row(
        children: [
          for (final (i, heading) in ['Token', 'Professional', 'Modern'].indexed)
            Container(
              width: widths[i],
              padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 16),
              decoration: BoxDecoration(color: c.bgSubtle, border: border),
              child: Text(heading, style: czTextStyle(size: 11, weight: 800, color: c.textSoft)),
            ),
        ],
      ),
    ];
    for (final (i, row) in czShowcaseTokenRows.indexed) {
      if (i == 0 || czShowcaseTokenRows[i - 1].group != row.group) {
        rows.add(
          Container(
            width: 640,
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
            decoration: BoxDecoration(color: c.bgSurface, border: border),
            child: Text(
              row.group.toUpperCase(),
              style: czTextStyle(size: 10.5, weight: 800, color: c.primary, letterSpacing: 0.63),
            ),
          ),
        );
      }
      rows.add(
        Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            cell(
              Text(
                row.label,
                maxLines: 1,
                softWrap: false,
                style: czTextStyle(size: 12, weight: t.font.wSemi, color: c.text),
              ),
              width: widths[0],
            ),
            cell(
              value(row, row.professional),
              width: widths[1],
              color: t.key == CzThemeKey.professional ? c.primarySoft : null,
            ),
            cell(value(row, row.modern), width: widths[2], color: t.key == CzThemeKey.modern ? c.primarySoft : null),
          ],
        ),
      );
    }
    return DsSection(
      number: '09',
      title: 'Theme comparison — Professional vs Modern',
      sub: const Text(
        'Every switchable token, both values, one table. Colors, states, spacing grid, icons, copy and data are identical; only these tokens change.',
      ),
      child: CzCard(
        pad: 0,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: IntrinsicWidth(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [for (final r in rows) IntrinsicHeight(child: r)],
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 16),
              child: Text(
                'Highlighted column = currently active theme.',
                style: czTextStyle(size: 11, weight: 400, color: c.textSoft),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
