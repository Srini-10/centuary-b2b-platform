import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzPromoBanner extends StatelessWidget {
  const CzPromoBanner({super.key, required this.eyebrow, required this.title, this.body, this.compact = false});

  final String eyebrow;
  final String title;
  final String? body;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    const white = CzExtra.white;
    final bubble = compact ? 80.0 : 110.0;
    return Container(
      clipBehavior: Clip.hardEdge,
      padding: compact
          ? const EdgeInsets.symmetric(vertical: 13, horizontal: 15)
          : const EdgeInsets.symmetric(vertical: 16, horizontal: 18),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(t.radius.card),
        gradient: LinearGradient(
          begin: const Alignment(-0.97, -0.26),
          end: const Alignment(0.97, 0.26),
          colors: [t.color.primary, czBrand[900]!],
        ),
        boxShadow: compact ? null : t.shadow.cardHover,
      ),
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Positioned(
            top: compact ? -27 : -34,
            right: compact ? -29 : -36,
            child: Container(
              width: bubble,
              height: bubble,
              decoration: const BoxDecoration(color: CzExtra.onDarkBubble, shape: BoxShape.circle),
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Opacity(
                opacity: compact ? 1 : 0.9,
                child: Text(
                  eyebrow,
                  style: czTextStyle(
                    size: compact ? 10 : 11,
                    weight: 800,
                    color: white,
                    letterSpacing: compact ? 0.8 : 0.88,
                  ),
                ),
              ),
              SizedBox(height: compact ? 2 : 3),
              Text(
                title,
                style: czTextStyle(size: compact ? 14.5 : 17, weight: 800, color: white, height: 1.25),
              ),
              if (body case final body?) ...[
                const SizedBox(height: 3),
                Opacity(
                  opacity: 0.9,
                  child: Text(body, style: czTextStyle(size: 11.5, weight: 400, color: white)),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}
