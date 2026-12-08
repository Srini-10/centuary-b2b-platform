import 'package:flutter/material.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';
import 'cz_button.dart';
import 'cz_checkbox.dart';
import 'cz_field.dart';
import 'cz_search_bar.dart';
import 'cz_segmented_control.dart';
import 'cz_sheet.dart';

class CzMultiSelect<T> extends StatelessWidget {
  const CzMultiSelect({
    super.key,
    required this.value,
    required this.options,
    required this.onChanged,
    this.placeholder = 'All',
    this.title,
    this.error,
  });

  final List<T> value;
  final List<CzSegment<T>> options;
  final ValueChanged<List<T>> onChanged;
  final String placeholder;
  final String? title;
  final bool? error;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final field = CzField.of(context);
    final invalid = error ?? field?.invalid ?? false;
    final summary = value.isEmpty
        ? placeholder
        : value.length == 1
        ? options.where((o) => o.value == value.first).firstOrNull?.label ?? '${value.first}'
        : '${value.length} selected';
    return CzPressable(
      label: field?.label,
      onTap: () => presentCzSheet<void>(
        context,
        (_) => _MultiSheet<T>(
          title: title ?? field?.label ?? placeholder,
          options: options,
          initial: value,
          onChanged: onChanged,
        ),
      ),
      builder: (pressed) => Container(
        height: 44,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: c.bgSurface,
          borderRadius: BorderRadius.circular(t.radius.input),
          border: Border.all(color: invalid ? c.error : (pressed ? c.primary : c.borderStrong)),
        ),
        child: Row(
          spacing: 7,
          children: [
            Expanded(
              child: Text(
                summary,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: czTextStyle(
                  size: 14,
                  weight: value.isEmpty ? t.font.wBody : t.font.wSemi,
                  color: value.isEmpty ? c.textSoft : c.text,
                ),
              ),
            ),
            if (value.length > 1)
              Container(
                constraints: const BoxConstraints(minWidth: 17),
                height: 17,
                padding: const EdgeInsets.symmetric(horizontal: 4),
                alignment: Alignment.center,
                decoration: BoxDecoration(color: c.primary, borderRadius: BorderRadius.circular(999)),
                child: Text(
                  '${value.length}',
                  style: czTextStyle(size: 10, weight: 800, color: CzExtra.white, height: 1),
                ),
              ),
            CzIcon(CzIcons.chevronDown, size: 15, color: c.textFaint),
          ],
        ),
      ),
    );
  }
}

class _MultiSheet<T> extends StatefulWidget {
  const _MultiSheet({required this.title, required this.options, required this.initial, required this.onChanged});

  final String title;
  final List<CzSegment<T>> options;
  final List<T> initial;
  final ValueChanged<List<T>> onChanged;

  @override
  State<_MultiSheet<T>> createState() => _MultiSheetState<T>();
}

class _MultiSheetState<T> extends State<_MultiSheet<T>> {
  late List<T> _selected = [...widget.initial];
  final _query = TextEditingController();

  @override
  void dispose() {
    _query.dispose();
    super.dispose();
  }

  void _set(List<T> next) {
    setState(() => _selected = next);
    widget.onChanged(next);
  }

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final query = _query.text.toLowerCase();
    final shown = widget.options.where((o) => query.isEmpty || o.label.toLowerCase().contains(query)).toList();
    return CzSheet(
      title: widget.title,
      actions: [
        CzButton(
          label: 'Done',
          icon: CzIcons.check,
          onPressed: () => Navigator.of(context).pop(),
        ),
      ],
      footer: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            spacing: 6,
            children: [
              CzButton(
                label: 'Select all',
                size: CzButtonSize.sm,
                variant: CzButtonVariant.ghost,
                onPressed: () => _set([for (final o in shown) o.value]),
              ),
              CzButton(
                label: 'Clear all',
                size: CzButtonSize.sm,
                variant: CzButtonVariant.ghost,
                onPressed: () => _set([]),
              ),
            ],
          ),
          CzButton(
            label: _selected.isEmpty ? 'Done' : 'Confirm (${_selected.length})',
            size: CzButtonSize.sm,
            icon: CzIcons.check,
            onPressed: () => Navigator.of(context).pop(),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (widget.options.length > 6)
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: CzSearchBar(controller: _query, placeholder: 'Search', onChanged: (_) => setState(() {})),
            ),
          if (shown.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Text('No matches', style: czTextStyle(size: 12, weight: 400, color: t.color.textSoft)),
            ),
          for (final option in shown)
            CzCheckbox(
              on: _selected.contains(option.value),
              label: option.label,
              onChanged: (on) =>
                  _set(on ? [..._selected, option.value] : _selected.where((v) => v != option.value).toList()),
            ),
        ],
      ),
    );
  }
}
