import 'package:flutter/material.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';
import 'cz_field.dart';
import 'cz_segmented_control.dart';
import 'cz_sheet.dart';

// The trigger looks like the prototype's select; tapping opens the options as a bottom sheet.
class CzSelect<T> extends StatelessWidget {
  const CzSelect({
    super.key,
    required this.value,
    required this.options,
    required this.onChanged,
    this.placeholder = 'Select',
    this.title,
    this.error,
    this.enabled = true,
  });

  final T? value;
  final List<CzSegment<T>> options;
  final ValueChanged<T> onChanged;
  final String placeholder;
  final String? title;
  final bool? error;
  // A fixed choice still shows its value, without the chevron or the sheet.
  final bool enabled;

  Future<void> _open(BuildContext context) async {
    final picked = await showCzSheet<T>(
      context,
      title: title ?? CzField.of(context)?.label ?? placeholder,
      builder: (sheet) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [for (final option in options) _Option(option: option, selected: option.value == value)],
      ),
    );
    if (picked != null) onChanged(picked);
  }

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final field = CzField.of(context);
    final invalid = error ?? field?.invalid ?? false;
    final label = options.where((o) => o.value == value).firstOrNull?.label ?? placeholder;
    return CzPressable(
      onTap: enabled ? () => _open(context) : null,
      label: field?.label,
      builder: (pressed) => Container(
        height: 44,
        padding: const EdgeInsets.only(left: 12, right: 12),
        decoration: BoxDecoration(
          color: c.bgSurface,
          borderRadius: BorderRadius.circular(t.radius.input),
          border: Border.all(color: invalid ? c.error : (pressed ? c.primary : c.borderStrong)),
        ),
        child: Row(
          spacing: 8,
          children: [
            Expanded(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: czTextStyle(size: 14, weight: 400, color: c.text),
              ),
            ),
            if (enabled) CzIcon(CzIcons.chevronDown, size: 16, color: c.textSoft),
          ],
        ),
      ),
    );
  }
}

class _Option<T> extends StatelessWidget {
  const _Option({required this.option, required this.selected});

  final CzSegment<T> option;
  final bool selected;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return CzPressable(
      onTap: () => Navigator.of(context).pop(option.value),
      selected: selected,
      builder: (pressed) => Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: selected ? c.primarySoft : (pressed ? c.bgSubtle : null),
          border: Border(bottom: BorderSide(color: c.border)),
        ),
        child: Row(
          spacing: 8,
          children: [
            Expanded(
              child: Text(
                option.label,
                style: czTextStyle(
                  size: 14,
                  weight: selected ? t.font.wBold : t.font.wBody,
                  color: selected ? c.primary : c.text,
                ),
              ),
            ),
            if (selected) CzIcon(CzIcons.check, size: 16, color: c.primary, stroke: CzStroke.heavy),
          ],
        ),
      ),
    );
  }
}
