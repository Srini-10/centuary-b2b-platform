import 'package:flutter/material.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_pressable.dart';
import '../theme/cz_theme.dart';
import 'cz_field.dart';

// Dates travel as IST calendar days (YYYY-MM-DD) and show like the prototype's date input (dd/mm/yyyy).
class CzDateInput extends StatelessWidget {
  const CzDateInput({super.key, required this.value, required this.onChanged, this.error});

  final String value;
  final ValueChanged<String> onChanged;
  final bool? error;

  static DateTime? parse(String iso) => iso.isEmpty ? null : DateTime.parse('${iso}T00:00:00Z');

  static String _two(int n) => n.toString().padLeft(2, '0');

  Future<void> _pick(BuildContext context) async {
    final current = parse(value);
    final picked = await showDatePicker(
      context: context,
      initialDate: current ?? DateTime.now(),
      firstDate: DateTime(2020),
      lastDate: DateTime(2040),
    );
    if (picked != null) onChanged('${picked.year}-${_two(picked.month)}-${_two(picked.day)}');
  }

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final field = CzField.of(context);
    final invalid = error ?? field?.invalid ?? false;
    final date = parse(value);
    return CzPressable(
      label: field?.label,
      onTap: () => _pick(context),
      builder: (pressed) => Container(
        height: 44,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: c.bgSurface,
          borderRadius: BorderRadius.circular(t.radius.input),
          border: Border.all(color: invalid ? c.error : (pressed ? c.primary : c.borderStrong)),
        ),
        child: Row(
          children: [
            Expanded(
              child: Text(
                date == null ? 'dd/mm/yyyy' : '${_two(date.day)}/${_two(date.month)}/${date.year}',
                style: czTextStyle(size: 14, weight: 400, color: date == null ? c.textFaint : c.text),
              ),
            ),
            CzIcon(CzIcons.calendarDays, size: 16, color: c.textSoft),
          ],
        ),
      ),
    );
  }
}
