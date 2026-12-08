import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';
import 'cz_grid.dart';

// Shimmer: a 4×-wide three-stop gradient slides across the box every 1.4 s, as in the prototype's czshimmer.
class CzSkeleton extends StatefulWidget {
  const CzSkeleton({super.key, this.width, this.height = 12, this.radius = 6});

  final double? width;
  final double height;
  final double radius;

  @override
  State<CzSkeleton> createState() => _CzSkeletonState();
}

class _CzSkeletonState extends State<CzSkeleton> with SingleTickerProviderStateMixin {
  late final _controller = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400));
  late final _curve = CurvedAnimation(parent: _controller, curve: Curves.easeInOut);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _controller.stop();
    } else if (!_controller.isAnimating) {
      _controller.repeat();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.cz.color;
    return SizedBox(
      width: widget.width,
      height: widget.height,
      child: AnimatedBuilder(
        animation: _curve,
        builder: (context, _) => DecoratedBox(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(widget.radius),
            gradient: LinearGradient(
              begin: Alignment.centerLeft,
              end: const Alignment(7, 0),
              colors: [c.skeleton, c.skeletonHi, c.skeleton],
              stops: const [0.25, 0.37, 0.63],
              transform: _Slide(1 - _curve.value),
            ),
          ),
        ),
      ),
    );
  }
}

class _Slide extends GradientTransform {
  const _Slide(this.position);

  final double position;

  @override
  Matrix4 transform(Rect bounds, {TextDirection? textDirection}) =>
      Matrix4.translationValues(-3 * bounds.width * position, 0, 0);
}

class CzSkeletonCard extends StatelessWidget {
  const CzSkeletonCard({super.key, this.lines = 3});

  final int lines;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    return Container(
      padding: EdgeInsets.all(t.space.cardPad),
      decoration: BoxDecoration(
        color: t.color.bgSurface,
        border: Border.all(color: t.color.border),
        borderRadius: BorderRadius.circular(t.radius.card),
        boxShadow: t.shadow.card,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        spacing: 9,
        children: [
          Row(
            spacing: 10,
            children: [
              CzSkeleton(width: 34, height: 34, radius: t.radius.card > 10 ? 12 : 9),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 6,
                  children: [
                    FractionallySizedBox(widthFactor: 0.55, child: CzSkeleton(height: 9)),
                    FractionallySizedBox(widthFactor: 0.32, child: CzSkeleton(height: 14)),
                  ],
                ),
              ),
            ],
          ),
          for (var i = 0; i < lines - 1; i++)
            FractionallySizedBox(widthFactor: i.isOdd ? 0.72 : 0.88, child: const CzSkeleton(height: 8)),
        ],
      ),
    );
  }
}

class CzSkeletonList extends StatelessWidget {
  const CzSkeletonList({super.key, this.count = 5, this.hasLeading = true, this.hasTrailing = true});

  final int count;
  final bool hasLeading;
  final bool hasTrailing;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: 10,
      children: [
        for (var i = 0; i < count; i++)
          Container(
            padding: EdgeInsets.all(t.space.cardPad),
            decoration: BoxDecoration(
              color: t.color.bgSurface,
              border: Border.all(color: t.color.border),
              borderRadius: BorderRadius.circular(t.radius.card),
              boxShadow: t.shadow.card,
            ),
            child: Row(
              spacing: 12,
              children: [
                if (hasLeading) CzSkeleton(width: 36, height: 36, radius: t.radius.card > 10 ? 10 : 8),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    spacing: 6,
                    children: [
                      FractionallySizedBox(widthFactor: i.isEven ? 0.62 : 0.76, child: const CzSkeleton(height: 12)),
                      FractionallySizedBox(widthFactor: i.isEven ? 0.44 : 0.54, child: const CzSkeleton(height: 9)),
                    ],
                  ),
                ),
                if (hasTrailing) const CzSkeleton(width: 68, height: 22, radius: 999),
              ],
            ),
          ),
      ],
    );
  }
}

class CzSkeletonProductGrid extends StatelessWidget {
  const CzSkeletonProductGrid({super.key, this.count = 6});

  final int count;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    return CzGrid(
      columns: 2,
      gap: 10,
      children: [
        for (var i = 0; i < count; i++)
          Container(
            padding: EdgeInsets.all(t.space.cardPad),
            decoration: BoxDecoration(
              color: t.color.bgSurface,
              border: Border.all(color: t.color.border),
              borderRadius: BorderRadius.circular(t.radius.card),
              boxShadow: t.shadow.card,
            ),
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              spacing: 8,
              children: [
                CzSkeleton(height: 92, radius: 8),
                FractionallySizedBox(widthFactor: 0.78, child: CzSkeleton(height: 12)),
                FractionallySizedBox(widthFactor: 0.48, child: CzSkeleton(height: 10)),
              ],
            ),
          ),
      ],
    );
  }
}

class CzSkeletonHome extends StatelessWidget {
  const CzSkeletonHome({super.key});

  @override
  Widget build(BuildContext context) {
    return const Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: 12,
      children: [
        CzGrid(
          columns: 2,
          gap: 10,
          children: [
            CzSkeletonCard(lines: 2),
            CzSkeletonCard(lines: 2),
            CzSkeletonCard(lines: 2),
            CzSkeletonCard(lines: 2),
          ],
        ),
        CzSkeletonList(count: 3, hasLeading: true, hasTrailing: true),
      ],
    );
  }
}

class CzSkeletonDetail extends StatelessWidget {
  const CzSkeletonDetail({super.key, this.items = 3});

  final int items;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: 12,
      children: [
        const CzSkeletonCard(lines: 3),
        const CzSkeletonCard(lines: 4),
        CzSkeletonList(count: items, hasLeading: false, hasTrailing: true),
      ],
    );
  }
}
