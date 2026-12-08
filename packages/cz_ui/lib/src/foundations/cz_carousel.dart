import 'package:flutter/widgets.dart';

// A sideways-scrolling row of equal-width cards, all as tall as the tallest (the home screen's latest products).
class CzCarousel extends StatelessWidget {
  const CzCarousel({super.key, required this.itemWidth, required this.children, this.gap = 10});

  final double itemWidth;
  final double gap;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => SingleChildScrollView(
    scrollDirection: Axis.horizontal,
    clipBehavior: Clip.none,
    padding: const EdgeInsets.only(bottom: 6),
    child: IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: gap,
        children: [for (final child in children) SizedBox(width: itemWidth, child: child)],
      ),
    ),
  );
}
