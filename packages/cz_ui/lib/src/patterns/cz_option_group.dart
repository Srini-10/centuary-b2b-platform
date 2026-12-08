import 'package:flutter/widgets.dart';

import '../components/cz_filter_chips.dart';
import '../components/cz_segmented_control.dart';
import '../theme/cz_theme.dart';

// A labelled row of variant pills on the product screen: Colour, Size / width, GSM.
class CzOptionGroup<T> extends StatelessWidget {
  const CzOptionGroup({
    super.key,
    required this.label,
    required this.options,
    required this.value,
    required this.onChanged,
  });

  final String label;
  final List<CzSegment<T>> options;
  final T value;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 6,
      children: [
        Text(
          label,
          style: czTextStyle(size: 11.5, weight: t.font.wBold, color: t.color.textMid),
        ),
        CzFilterChips<T>(options: options, value: value, onChanged: onChanged, variant: CzChipVariant.option),
      ],
    );
  }
}
