import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';

class CzSegment<T> {
  const CzSegment(this.value, this.label);

  final T value;
  final String label;
}

class CzSegmentedControl<T> extends StatelessWidget {
  const CzSegmentedControl({
    super.key,
    required this.segments,
    required this.value,
    required this.onChanged,
    this.expand = false,
    this.scroll = false,
  });

  final List<CzSegment<T>> segments;
  final T value;
  final ValueChanged<T> onChanged;
  final bool expand;
  // More tabs than fit keep their natural width and scroll inside a full-width track, like the agent's account tabs.
  final bool scroll;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final items = [
      for (final segment in segments)
        _SegmentItem(segment: segment, on: segment.value == value, fit: expand, onTap: () => onChanged(segment.value)),
    ];
    if (scroll) {
      return Semantics(
        container: true,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(t.radius.button + 2),
          child: ColoredBox(
            color: c.bgInset,
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.all(3),
              child: Row(mainAxisSize: MainAxisSize.min, spacing: 3, children: items),
            ),
          ),
        ),
      );
    }
    final track = Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(color: c.bgInset, borderRadius: BorderRadius.circular(t.radius.button + 2)),
      child: Row(
        mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
        spacing: 3,
        children: expand ? [for (final item in items) Expanded(child: item)] : items,
      ),
    );
    return Semantics(
      container: true,
      child: expand
          ? track
          : Align(
              alignment: Alignment.centerLeft,
              child: SingleChildScrollView(scrollDirection: Axis.horizontal, child: track),
            ),
    );
  }
}

class _SegmentItem<T> extends StatelessWidget {
  const _SegmentItem({required this.segment, required this.on, required this.fit, required this.onTap});

  final CzSegment<T> segment;
  final bool on;
  // Equal-width segments shrink a label that doesn't fit (large text, narrow phones) instead of clipping it.
  final bool fit;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final label = Text(
      segment.label,
      maxLines: 1,
      softWrap: false,
      style: czTextStyle(size: 12.5, weight: on ? t.font.wBold : t.font.wMed, color: on ? c.text : c.textMid),
    );
    return Semantics(
      inMutuallyExclusiveGroup: true,
      checked: on,
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 15),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: on ? c.bgSurface : null,
            borderRadius: BorderRadius.circular(t.radius.button),
            boxShadow: on ? t.shadow.card : null,
          ),
          child: fit ? FittedBox(fit: BoxFit.scaleDown, child: label) : label,
        ),
      ),
    );
  }
}
