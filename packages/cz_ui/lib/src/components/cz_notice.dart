import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';

enum CzNoticeTone { info, success, error }

// A tinted strip in the state's colour: the volume nudge and offer lines (bold), or a small lock or late-payer note.
class CzNotice extends StatelessWidget {
  const CzNotice(this.text, {super.key, this.icon, this.tone = CzNoticeTone.info, this.small = false});

  final String text;
  final CzIcons? icon;
  final CzNoticeTone tone;
  final bool small;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final (bg, fg) = switch (tone) {
      CzNoticeTone.info => (c.infoBg, c.info),
      CzNoticeTone.success => (c.successBg, c.success),
      CzNoticeTone.error => (c.errorBg, c.error),
    };
    final lock = small && tone == CzNoticeTone.info;
    return Container(
      padding: small
          ? EdgeInsets.symmetric(vertical: lock ? 7 : 6, horizontal: 10)
          : const EdgeInsets.symmetric(vertical: 8, horizontal: 12),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(small ? 8 : t.radius.input)),
      child: Row(
        crossAxisAlignment: lock ? CrossAxisAlignment.start : CrossAxisAlignment.center,
        spacing: small ? 6 : 7,
        children: [
          if (icon case final icon?)
            Padding(
              padding: EdgeInsets.only(top: lock ? 1 : 0),
              child: CzIcon(icon, size: small ? (lock ? 13 : 12) : 14, color: fg),
            ),
          Expanded(
            child: Text(
              text,
              style: czTextStyle(
                size: small ? 11.5 : 12,
                weight: small ? 400 : t.font.wSemi,
                color: fg,
                height: lock ? 1.5 : null,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
