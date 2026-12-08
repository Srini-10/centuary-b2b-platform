import 'package:flutter/widgets.dart';

import '../../components/cz_card.dart';
import '../../foundations/cz_dashed.dart';
import '../../theme/cz_theme.dart';
import '../../theme/cz_tokens.g.dart';
import '../ds_parts.dart';

class DsType extends StatelessWidget {
  const DsType({super.key});

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final type = t.typography;
    final rows = <(String, CzTypeSpec, bool)>[
      ('Display', type.display, false),
      ('H1', type.h1, false),
      ('H2', type.h2, false),
      ('H3', type.h3, false),
      ('H4', type.h4, false),
      ('Body', type.body, false),
      ('Caption', type.caption, false),
      ('KPI numeral', type.kpi, true),
    ];
    return DsSection(
      number: '03',
      title: 'Typography',
      sub: Text.rich(
        TextSpan(
          children: [
            TextSpan(text: '${t.name} uses '),
            TextSpan(
              text: 'Inter',
              style: TextStyle(fontVariations: [FontVariation.weight(t.font.wBold.toDouble())]),
            ),
            const TextSpan(
              text: '. Professional pairs calm medium weights; Modern goes heavier with extra-large numerals.',
            ),
          ],
        ),
      ),
      child: CzCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            for (final (label, spec, kpi) in rows)
              CustomPaint(
                painter: CzDashedPainter(color: c.border, line: true),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 11),
                  child: _TypeRow(
                    label: label,
                    sample: kpi ? '₹12,45,800' : 'Centuary Processing Mill',
                    style: czTextStyle(
                      size: spec.size,
                      weight: spec.weight,
                      color: c.text,
                      height: spec.height,
                    ).copyWith(fontFeatures: kpi ? const [FontFeature.tabularFigures()] : null),
                    spec: '${dsNum(spec.size)}px / ${spec.weight} / ${dsNum(spec.height)}',
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _TypeRow extends StatelessWidget {
  const _TypeRow({required this.label, required this.sample, required this.style, required this.spec});

  final String label;
  final String sample;
  final TextStyle style;
  final String spec;

  @override
  Widget build(BuildContext context) {
    final c = context.cz.color;
    final scaler = MediaQuery.textScalerOf(context);
    double measure(String text, TextStyle style) {
      final painter = TextPainter(
        text: TextSpan(text: text, style: style),
        textDirection: TextDirection.ltr,
        textScaler: scaler,
      )..layout();
      final width = painter.width;
      painter.dispose();
      return width;
    }

    final labelBox = SizedBox(
      width: 100,
      child: Text(label, style: czTextStyle(size: 11, weight: 600, color: c.textSoft)),
    );
    final specimen = Text(sample, style: style);
    Widget line(List<Widget> children) => Row(
      crossAxisAlignment: CrossAxisAlignment.baseline,
      textBaseline: TextBaseline.alphabetic,
      spacing: 18,
      children: children,
    );
    // Wraps like the prototype's flex row, but the specimen moves to its own line instead of running under the chip.
    return LayoutBuilder(
      builder: (context, box) {
        final head = 118 + measure(sample, style);
        if (head + 18 + measure(spec, czMonoStyle(size: 10.5, color: c.textSoft)) + 14 <= box.maxWidth) {
          return line([labelBox, Expanded(child: specimen), DsSpec(spec)]);
        }
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 6,
          children: [
            if (head <= box.maxWidth) line([labelBox, Expanded(child: specimen)]) else ...[labelBox, specimen],
            DsSpec(spec),
          ],
        );
      },
    );
  }
}
