import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import '../components/cz_toaster.dart';
import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

String dsHex(Color color) => '#${(color.toARGB32() & 0xFFFFFF).toRadixString(16).padLeft(6, '0').toUpperCase()}';

String dsNum(num v) => v == v.truncate() ? '${v.toInt()}' : '$v';

String dsIconName(CzIcons icon) => icon.name[0].toUpperCase() + icon.name.substring(1);

class DsSection extends StatelessWidget {
  const DsSection({super.key, required this.number, required this.title, this.sub, required this.child});

  final String number;
  final String title;
  final Widget? sub;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.baseline,
          textBaseline: TextBaseline.alphabetic,
          spacing: 10,
          children: [
            Text(
              number,
              style: czTextStyle(
                size: 12,
                weight: 800,
                color: c.primary,
              ).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
            ),
            Flexible(
              child: Text(
                title,
                style: czTextStyle(size: t.typography.h1.size, weight: t.typography.h1.weight, color: c.text),
              ),
            ),
          ],
        ),
        if (sub case final sub?)
          Padding(
            padding: const EdgeInsets.only(top: 4, bottom: 14),
            child: DefaultTextStyle.merge(
              style: czTextStyle(size: 12.5, weight: 400, color: c.textSoft, height: 1.5),
              child: sub,
            ),
          )
        else
          const SizedBox(height: 14),
        child,
      ],
    );
  }
}

// Inline like the prototype's span: sits on the text baseline and flows with the sentence.
InlineSpan dsSpecSpan(String text) =>
    WidgetSpan(alignment: PlaceholderAlignment.baseline, baseline: TextBaseline.alphabetic, child: DsSpec(text));

class DsSpec extends StatelessWidget {
  const DsSpec(this.text, {super.key, this.wrap = false});

  final String text;
  final bool wrap;

  @override
  Widget build(BuildContext context) {
    final c = context.cz.color;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 2, horizontal: 7),
      decoration: BoxDecoration(color: c.bgInset, borderRadius: BorderRadius.circular(5)),
      child: Text(
        text,
        maxLines: wrap ? null : 1,
        style: czMonoStyle(size: 10.5, color: c.textSoft),
      ),
    );
  }
}

class DsSwatch extends StatelessWidget {
  const DsSwatch({super.key, required this.color, required this.name, this.big = false});

  final Color color;
  final String name;
  final bool big;

  @override
  Widget build(BuildContext context) {
    final c = context.cz.color;
    final hex = dsHex(color);
    final light = RegExp(r'^#F|^#E[0-9A-F]').hasMatch(hex);
    return CzPressable(
      label: 'Copy $hex',
      onTap: () {
        Clipboard.setData(ClipboardData(text: hex));
        showCzToast(context, 'Copied $hex');
      },
      builder: (_) => SizedBox(
        width: big ? 120 : 92,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              height: big ? 64 : 48,
              padding: const EdgeInsets.all(6),
              alignment: Alignment.bottomLeft,
              decoration: BoxDecoration(
                color: color,
                borderRadius: BorderRadius.circular(context.cz.radius.input),
                border: Border.all(color: light ? c.border : const Color(0x00000000)),
              ),
              child: CzIcon(CzIcons.copy, size: 11, color: light ? c.textFaint : CzExtra.onDarkText),
            ),
            const SizedBox(height: 4),
            Text(
              name,
              style: czTextStyle(size: 10.5, weight: context.cz.font.wBold, color: c.text),
            ),
            Text(hex, style: czMonoStyle(size: 10, color: c.textSoft)),
          ],
        ),
      ),
    );
  }
}
