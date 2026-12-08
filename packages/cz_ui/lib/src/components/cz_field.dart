import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';

class CzField extends StatelessWidget {
  const CzField({super.key, this.label, this.hint, this.error, this.required = false, required this.child});

  final String? label;
  final String? hint;
  final String? error;
  final bool required;
  final Widget child;

  static CzFieldScope? of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<CzFieldScope>();

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: 5,
      children: [
        if (label case final label?)
          Text.rich(
            TextSpan(
              text: label,
              children: [
                if (required)
                  TextSpan(
                    text: ' *',
                    style: TextStyle(color: c.primary),
                  ),
              ],
            ),
            style: czTextStyle(size: 12, weight: t.font.wSemi, color: c.textMid),
          ),
        CzFieldScope(label: label, invalid: error != null, child: child),
        if (hint != null && error == null) Text(hint!, style: czTextStyle(size: 11, weight: 400, color: c.textSoft)),
        if (error case final error?)
          Semantics(
            liveRegion: true,
            child: Row(
              spacing: 4,
              children: [
                CzIcon(CzIcons.alertTriangle, size: 12, color: c.error),
                Flexible(
                  child: Text(error, style: czTextStyle(size: 11.5, weight: 400, color: c.error)),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

class CzFieldScope extends InheritedWidget {
  const CzFieldScope({super.key, required this.label, required this.invalid, required super.child});

  final String? label;
  final bool invalid;

  @override
  bool updateShouldNotify(CzFieldScope old) => old.label != label || old.invalid != invalid;
}
