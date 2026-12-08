import 'package:flutter/material.dart';

import '../format/cz_format.dart';
import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';
import 'cz_button.dart';
import 'cz_date_input.dart';
import 'cz_field.dart';
import 'cz_sheet.dart';

class CzDateRange extends StatelessWidget {
  const CzDateRange({
    super.key,
    required this.from,
    required this.to,
    required this.onChanged,
    this.placeholder = 'Any date',
    this.compact = false,
  });

  final String from;
  final String to;
  final void Function(String from, String to) onChanged;
  final String placeholder;
  // The prototype's 190-wide trigger under other filters, rather than the full row.
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final start = CzDateInput.parse(from);
    final end = CzDateInput.parse(to);
    final has = start != null || end != null;
    final summary = start != null && end != null
        ? '${fmtShortDate(start)} – ${fmtShortDate(end)}'
        : start != null
        ? 'From ${fmtShortDate(start)}'
        : end != null
        ? 'Until ${fmtShortDate(end)}'
        : placeholder;
    final trigger = CzPressable(
      label: 'Date range',
      onTap: () => presentCzSheet<void>(context, (_) => _RangeSheet(from: from, to: to, onChanged: onChanged)),
      builder: (pressed) => Container(
        height: 44,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: c.bgSurface,
          borderRadius: BorderRadius.circular(t.radius.input),
          border: Border.all(color: pressed ? c.primary : c.borderStrong),
        ),
        child: Row(
          spacing: 7,
          children: [
            CzIcon(CzIcons.calendarDays, size: 14, color: has ? c.primary : c.textFaint),
            Expanded(
              child: Text(
                summary,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: czTextStyle(
                  size: 14,
                  weight: has ? t.font.wSemi : t.font.wBody,
                  color: has ? c.text : c.textSoft,
                ),
              ),
            ),
            CzIcon(CzIcons.chevronDown, size: 15, color: c.textFaint),
          ],
        ),
      ),
    );
    return compact
        ? Align(
            alignment: Alignment.centerLeft,
            child: SizedBox(width: 190, child: trigger),
          )
        : trigger;
  }
}

class _RangeSheet extends StatefulWidget {
  const _RangeSheet({required this.from, required this.to, required this.onChanged});

  final String from;
  final String to;
  final void Function(String from, String to) onChanged;

  @override
  State<_RangeSheet> createState() => _RangeSheetState();
}

class _RangeSheetState extends State<_RangeSheet> {
  late String _from = widget.from;
  late String _to = widget.to;

  void _set(String from, String to) {
    setState(() {
      _from = from;
      _to = to;
    });
    widget.onChanged(from, to);
  }

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return CzSheet(
      title: 'Date range',
      icon: CzIcons.calendarDays,
      footer: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          CzButton(
            label: 'Clear',
            size: CzButtonSize.sm,
            variant: CzButtonVariant.ghost,
            onPressed: () => _set('', ''),
          ),
          CzButton(label: 'Done', size: CzButtonSize.sm, onPressed: () => Navigator.of(context).pop()),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 10,
        children: [
          CzField(
            label: 'From date',
            child: CzDateInput(value: _from, onChanged: (v) => _set(v, _to)),
          ),
          CzField(
            label: 'To date',
            child: CzDateInput(value: _to, onChanged: (v) => _set(_from, v)),
          ),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (final (label, days) in [('7d', 7), ('30d', 30), ('90d', 90), ('1y', 365)])
                CzPressable(
                  label: 'Last $label',
                  onTap: () {
                    final now = DateTime.now();
                    _set(istDate(now.subtract(Duration(days: days))), istDate(now));
                  },
                  builder: (_) => Container(
                    padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 11),
                    decoration: BoxDecoration(
                      color: c.bgSubtle,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: c.border),
                    ),
                    child: Text(
                      'Last $label',
                      style: czTextStyle(size: 11.5, weight: t.font.wSemi, color: c.textMid),
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
