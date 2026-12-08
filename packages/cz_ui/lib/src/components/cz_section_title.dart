import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';

class CzSectionTitle extends StatelessWidget {
  const CzSectionTitle(this.title, {super.key, this.right, this.flush = false});

  final String title;
  final Widget? right;
  // Without the title's own margins, for cards that pad their header themselves.
  final bool flush;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    return Padding(
      padding: flush ? EdgeInsets.zero : const EdgeInsets.only(top: 2, bottom: 10),
      child: Row(
        spacing: 10,
        children: [
          Expanded(
            child: Text(
              title,
              style: czTextStyle(size: t.typography.h3.size, weight: t.typography.h3.weight, color: t.color.text),
            ),
          ),
          ?right,
        ],
      ),
    );
  }
}
