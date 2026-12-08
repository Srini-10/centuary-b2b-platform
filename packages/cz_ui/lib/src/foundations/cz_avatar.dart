import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzAvatar extends StatelessWidget {
  const CzAvatar(this.name, {super.key, this.size = 32});

  final String name;
  final double size;

  static const _tones = ['info', 'success', 'violet', 'teal', 'pending'];

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    var hash = 0;
    for (final unit in name.codeUnits) {
      hash = (hash * 31 + unit) % 6;
    }
    final sem = t.dark ? czSemDark : czSemLight;
    final (bg, fg) = hash == 5
        ? (t.color.primarySoft, t.color.primary)
        : (sem['${_tones[hash]}Bg']!, sem[_tones[hash]]!);
    final initials = name.split(' ').where((w) => w.isNotEmpty).take(2).map((w) => w[0]).join().toUpperCase();
    return ExcludeSemantics(
      child: Container(
        width: size,
        height: size,
        alignment: Alignment.center,
        decoration: BoxDecoration(color: bg, shape: BoxShape.circle),
        child: Text(
          initials,
          style: czTextStyle(size: size * 0.36, weight: 700, color: fg),
        ),
      ),
    );
  }
}
