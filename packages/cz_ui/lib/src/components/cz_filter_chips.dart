import 'package:flutter/widgets.dart';

import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';
import 'cz_segmented_control.dart';

enum CzChipVariant { width, status, category, option }

// One row of single-select pills: the prototype's width filter, status filter, category chips and option pickers.
class CzFilterChips<T> extends StatelessWidget {
  const CzFilterChips({
    super.key,
    required this.options,
    required this.value,
    required this.onChanged,
    this.variant = CzChipVariant.width,
    this.scroll = false,
  });

  final List<CzSegment<T>> options;
  final T value;
  final ValueChanged<T> onChanged;
  final CzChipVariant variant;
  final bool scroll;

  @override
  Widget build(BuildContext context) {
    final chips = [
      for (final option in options)
        _Chip(label: option.label, on: option.value == value, variant: variant, onTap: () => onChanged(option.value)),
    ];
    if (!scroll) return Wrap(spacing: 7, runSpacing: 7, children: chips);
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(spacing: 7, children: chips),
    );
  }
}

class _Chip extends StatelessWidget {
  const _Chip({required this.label, required this.on, required this.variant, required this.onTap});

  final String label;
  final bool on;
  final CzChipVariant variant;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final modern = t.key == CzThemeKey.modern;
    final large = variant == CzChipVariant.category || variant == CzChipVariant.option;
    final (bg, fg) = !on
        ? (c.bgSurface, c.textMid)
        : switch (variant) {
            CzChipVariant.width => (c.primarySoft, c.primary),
            CzChipVariant.status => (c.primary, c.onPrimary),
            CzChipVariant.category => modern ? (c.primarySoft, c.brandText) : (c.primary, c.onPrimary),
            CzChipVariant.option => (c.primarySoft, c.brandText),
          };
    return CzPressable(
      onTap: onTap,
      selected: on,
      label: label,
      builder: (_) => Container(
        padding: EdgeInsets.symmetric(vertical: large ? 6 : 5, horizontal: large ? 13 : 12),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(color: on ? c.primary : c.border, width: variant == CzChipVariant.option ? 1.5 : 1),
        ),
        child: Text(
          label,
          maxLines: 1,
          style: czTextStyle(size: large ? 12 : 11.5, weight: on ? t.font.wBold : t.font.wMed, color: fg),
        ),
      ),
    );
  }
}
