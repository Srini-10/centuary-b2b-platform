import 'package:flutter/widgets.dart';

// Responsive multi-column grid with equal-height rows: adapts from 1 column on narrow phones to 2–4 columns on phones/tablets.
class CzGrid extends StatelessWidget {
  const CzGrid({super.key, this.columns = 2, this.gap = 10, this.responsive = true, required this.children});

  final int columns;
  final double gap;
  final bool responsive;
  final List<Widget> children;

  int _resolveColumns(double width) {
    if (!responsive) return columns;
    if (width < 340) return 1;
    if (width >= 900) return columns < 4 ? 4 : columns;
    if (width >= 600) return columns < 3 ? 3 : columns;
    return columns;
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final cols = _resolveColumns(constraints.maxWidth);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          spacing: gap,
          children: [
            for (var i = 0; i < children.length; i += cols)
              IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: gap,
                  children: [
                    for (var j = i; j < i + cols; j++)
                      Expanded(child: j < children.length ? children[j] : const SizedBox.shrink()),
                  ],
                ),
              ),
          ],
        );
      },
    );
  }
}
