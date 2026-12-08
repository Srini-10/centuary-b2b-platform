import 'package:flutter/widgets.dart';

import '../components/cz_badge.dart';
import '../components/cz_card.dart';
import '../components/cz_product_image.dart';
import '../theme/cz_theme.dart';

// The agent catalogue row: thumbnail, name, short number line, width badges, price per unit and an ADD or "in cart" slot.
class CzProductRow extends StatelessWidget {
  const CzProductRow({
    super.key,
    required this.name,
    required this.line,
    this.sizes = const [],
    required this.price,
    required this.per,
    required this.action,
    required this.onTap,
    this.imageUrl,
  });

  final String name;
  final String line;
  final List<String> sizes;
  final String price;
  final String per;
  final Widget action;
  final VoidCallback onTap;
  final String? imageUrl;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return CzCard(
      pad: 12,
      onTap: onTap,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 11,
        children: [
          CzProductImage(height: 60, width: 60, url: imageUrl),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: czTextStyle(size: 13, weight: t.font.wBold, color: c.text),
                ),
                const SizedBox(height: 1),
                Text(line, style: czTextStyle(size: 10.5, weight: 400, color: c.textSoft)),
                if (sizes.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 5,
                    runSpacing: 5,
                    children: [for (final size in sizes) CzBadge(size, tone: CzBadgeTone.mute)],
                  ),
                ],
                const SizedBox(height: 8),
                Row(
                  spacing: 8,
                  children: [
                    Expanded(
                      child: Text.rich(
                        TextSpan(
                          children: [
                            TextSpan(text: price),
                            TextSpan(
                              text: per,
                              style: czTextStyle(size: 10.5, weight: 400, color: c.textSoft),
                            ),
                          ],
                        ),
                        style: czTextStyle(size: 14, weight: t.font.wBold, color: c.text),
                      ),
                    ),
                    action,
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
