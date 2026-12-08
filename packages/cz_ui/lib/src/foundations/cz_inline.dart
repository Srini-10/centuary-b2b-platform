import 'package:flutter/widgets.dart';

enum CzAlign { start, center, end }

enum CzJustify { start, center, end, between }

class CzInline extends StatelessWidget {
  const CzInline({
    super.key,
    this.gap = 10,
    this.align = CzAlign.center,
    this.justify = CzJustify.start,
    this.nowrap = false,
    required this.children,
  });

  final double gap;
  final CzAlign align;
  final CzJustify justify;
  final bool nowrap;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    if (nowrap) {
      return Row(
        spacing: gap,
        crossAxisAlignment: switch (align) {
          CzAlign.start => CrossAxisAlignment.start,
          CzAlign.center => CrossAxisAlignment.center,
          CzAlign.end => CrossAxisAlignment.end,
        },
        mainAxisAlignment: switch (justify) {
          CzJustify.start => MainAxisAlignment.start,
          CzJustify.center => MainAxisAlignment.center,
          CzJustify.end => MainAxisAlignment.end,
          CzJustify.between => MainAxisAlignment.spaceBetween,
        },
        children: children,
      );
    }
    return Wrap(
      spacing: gap,
      runSpacing: gap,
      crossAxisAlignment: switch (align) {
        CzAlign.start => WrapCrossAlignment.start,
        CzAlign.center => WrapCrossAlignment.center,
        CzAlign.end => WrapCrossAlignment.end,
      },
      alignment: switch (justify) {
        CzJustify.start => WrapAlignment.start,
        CzJustify.center => WrapAlignment.center,
        CzJustify.end => WrapAlignment.end,
        CzJustify.between => WrapAlignment.spaceBetween,
      },
      children: children,
    );
  }
}
