import 'package:flutter/widgets.dart';

import '../foundations/cz_avatar.dart';
import '../theme/cz_theme.dart';

// Avatar, bold name and a soft line under it: account headers and the sales-agent card.
class CzPersonRow extends StatelessWidget {
  const CzPersonRow({
    super.key,
    required this.name,
    this.sub,
    this.avatarSize = 46,
    this.titleSize = 15,
    this.trailing,
  });

  final String name;
  final String? sub;
  final double avatarSize;
  final double titleSize;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return Row(
      spacing: 12,
      children: [
        CzAvatar(name, size: avatarSize),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                name,
                style: czTextStyle(size: titleSize, weight: t.font.wBold, color: c.text),
              ),
              if (sub case final sub?) Text(sub, style: czTextStyle(size: 11.5, weight: 400, color: c.textSoft)),
            ],
          ),
        ),
        ?trailing,
      ],
    );
  }
}
