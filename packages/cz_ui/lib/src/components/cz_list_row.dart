import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzListRow extends StatelessWidget {
  const CzListRow({
    super.key,
    required this.title,
    this.sub,
    this.icon,
    this.leading,
    this.trailing,
    this.onTap,
    this.divider = true,
    this.chevron = false,
  });

  final String title;
  final String? sub;
  final CzIcons? icon;
  final Widget? leading;
  final Widget? trailing;
  final VoidCallback? onTap;
  final bool divider;
  final bool chevron;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final lead =
        leading ??
        (icon == null
            ? null
            : Container(
                width: 34,
                height: 34,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: c.bgInset,
                  borderRadius: BorderRadius.circular(t.key == CzThemeKey.modern ? 12 : 8),
                ),
                child: CzIcon(icon!, size: 16, color: c.textMid),
              ));
    return CzPressable(
      onTap: onTap,
      button: onTap != null,
      builder: (pressed) => Container(
        padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 4),
        decoration: BoxDecoration(
          color: pressed ? c.bgSubtle : null,
          borderRadius: BorderRadius.circular(6),
          border: divider ? Border(bottom: BorderSide(color: c.border)) : null,
        ),
        child: Row(
          spacing: 12,
          children: [
            ?lead,
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: czTextStyle(size: 13, weight: t.font.wSemi, color: c.text),
                  ),
                  if (sub case final sub?)
                    Padding(
                      padding: const EdgeInsets.only(top: 1),
                      child: Text(
                        sub,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: czTextStyle(size: 11.5, weight: 400, color: c.textSoft),
                      ),
                    ),
                ],
              ),
            ),
            ?trailing,
            if (chevron) CzIcon(CzIcons.chevronRight, size: 15, color: c.textFaint),
          ],
        ),
      ),
    );
  }
}
