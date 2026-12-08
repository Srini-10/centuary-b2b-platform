import 'package:flutter/material.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_logo.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzMobileHeader extends StatelessWidget {
  const CzMobileHeader({
    super.key,
    required this.title,
    this.sub,
    this.logo = false,
    this.onBack,
    this.actions = const [],
  });

  final String title;
  final String? sub;
  final bool logo;
  final VoidCallback? onBack;
  final List<Widget> actions;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final solid = t.misc.headerStyle == CzHeaderStyle.solid;
    final back = onBack;
    return AnnotatedRegion(
      value: czSystemBars(lightIcons: solid || t.dark),
      child: Container(
        padding: EdgeInsets.fromLTRB(back == null ? 16 : 4, MediaQuery.paddingOf(context).top + 6, 16, 12),
        decoration: BoxDecoration(
          color: c.headerBg,
          boxShadow: t.shadow.header,
          border: solid ? null : Border(bottom: BorderSide(color: c.headerBorder)),
        ),
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 34),
          child: Row(
            children: [
              if (back != null)
                Semantics(
                  button: true,
                  label: 'Back',
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: back,
                    child: SizedBox(
                      width: 42,
                      height: 34,
                      child: Padding(
                        padding: const EdgeInsets.only(left: 12),
                        child: Align(
                          alignment: Alignment.centerLeft,
                          child: CzIcon(CzIcons.arrowLeft, size: 20, color: c.headerText),
                        ),
                      ),
                    ),
                  ),
                ),
              if (logo) ...[CzLogo(size: 30, light: solid), const SizedBox(width: 10)],
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: czTextStyle(size: 16.5, weight: t.font.wBold, color: c.headerText),
                    ),
                    if (sub case final sub?)
                      Text(
                        sub,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: czTextStyle(size: 11, weight: t.font.wMed, color: solid ? c.headerSub : c.textSoft),
                      ),
                  ],
                ),
              ),
              if (actions.isNotEmpty) ...[const SizedBox(width: 10), Row(spacing: 4, children: actions)],
            ],
          ),
        ),
      ),
    );
  }
}
