import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';

// A line on the apps' order detail: struck through with its reason when the office rejected it.
class CzOrderItem extends StatelessWidget {
  const CzOrderItem({super.key, required this.name, required this.detail, required this.amount, this.rejection});

  final String name;
  final String detail;
  final String amount;
  final String? rejection;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final strike = rejection != null ? TextDecoration.lineThrough : null;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 8),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: c.border)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 8,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name,
                      style: czTextStyle(size: 12.5, weight: t.font.wSemi, color: c.text).copyWith(decoration: strike),
                    ),
                    Text(detail, style: czTextStyle(size: 10.5, weight: 400, color: c.textSoft)),
                  ],
                ),
              ),
              Text(
                amount,
                style: czTextStyle(size: 12.5, weight: t.font.wBold, color: c.text).copyWith(decoration: strike),
              ),
            ],
          ),
          if (rejection case final rejection?)
            Container(
              margin: const EdgeInsets.only(top: 5),
              padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 8),
              decoration: BoxDecoration(color: c.errorBg, borderRadius: BorderRadius.circular(7)),
              child: Text(rejection, style: czTextStyle(size: 11, weight: 400, color: c.error)),
            ),
        ],
      ),
    );
  }
}
