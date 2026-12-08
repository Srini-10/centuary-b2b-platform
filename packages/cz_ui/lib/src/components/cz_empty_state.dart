import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzEmptyState extends StatelessWidget {
  const CzEmptyState({super.key, this.icon = CzIcons.search, required this.title, this.body, this.action});

  final CzIcons icon;
  final String title;
  final String? body;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 38, horizontal: 20),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: BoxDecoration(
              color: c.bgInset,
              borderRadius: BorderRadius.circular(t.key == CzThemeKey.modern ? 18 : 12),
            ),
            child: Center(child: CzIcon(icon, size: 24, color: c.textFaint)),
          ),
          const SizedBox(height: 12),
          Text(
            title,
            textAlign: TextAlign.center,
            style: czTextStyle(size: 14, weight: t.font.wBold, color: c.text),
          ),
          if (body case final body?) ...[
            const SizedBox(height: 6),
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 300),
              child: Text(
                body,
                textAlign: TextAlign.center,
                style: czTextStyle(size: 12.5, weight: 400, color: c.textSoft, height: 1.5),
              ),
            ),
          ],
          if (action case final action?) ...[const SizedBox(height: 16), action],
        ],
      ),
    );
  }
}
