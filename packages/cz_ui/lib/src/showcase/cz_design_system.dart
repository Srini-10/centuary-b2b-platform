import 'package:flutter/widgets.dart';

import '../components/cz_card.dart';
import '../foundations/cz_pressable.dart';
import '../shell/cz_mobile_header.dart';
import '../theme/cz_theme.dart';
import 'sections/ds_brand.dart';
import 'sections/ds_buttons.dart';
import 'sections/ds_cards.dart';
import 'sections/ds_chips.dart';
import 'sections/ds_colors.dart';
import 'sections/ds_compare.dart';
import 'sections/ds_data.dart';
import 'sections/ds_extras.dart';
import 'sections/ds_forms.dart';
import 'sections/ds_icons.dart';
import 'sections/ds_type.dart';

// The living catalogue on mobile: every section renders from the active theme's tokens and cz_ui widgets.
class CzDesignSystem extends StatefulWidget {
  const CzDesignSystem({
    super.key,
    required this.orderLifecycle,
    required this.orderBranches,
    this.onBack,
    this.appearance,
  });

  final List<String> orderLifecycle;
  final List<String> orderBranches;
  final VoidCallback? onBack;
  final Widget? appearance;

  @override
  State<CzDesignSystem> createState() => _CzDesignSystemState();
}

class _CzDesignSystemState extends State<CzDesignSystem> {
  static const _labels = [
    'Brand',
    'Colors',
    'Typography',
    'Buttons',
    'Forms',
    'Cards & surfaces',
    'Status chips',
    'Icons',
    'Theme comparison',
    'Extras',
    'Data & pickers',
  ];
  final _keys = List.generate(_labels.length, (_) => GlobalKey());

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final sections = <Widget>[
      const DsBrand(),
      const DsColors(),
      const DsType(),
      const DsButtons(),
      const DsForms(),
      const DsCards(),
      DsChips(orderLifecycle: widget.orderLifecycle, orderBranches: widget.orderBranches),
      const DsIcons(),
      const DsCompare(),
      const DsExtras(),
      const DsData(),
    ];
    // The prototype pads the page clamp(18px, 4vw, 46px) in both themes.
    final pad = (MediaQuery.sizeOf(context).width * 0.04).clamp(18.0, 46.0);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        CzMobileHeader(title: 'Design system', sub: 'Live from the ${t.name} theme tokens', onBack: widget.onBack),
        Expanded(
          child: SingleChildScrollView(
            padding: EdgeInsets.fromLTRB(pad, pad, pad, 80),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 42,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: 12,
                  children: [
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        for (final (i, label) in _labels.indexed)
                          CzPressable(
                            label: label,
                            onTap: () => Scrollable.ensureVisible(
                              _keys[i].currentContext!,
                              duration: const Duration(milliseconds: 300),
                            ),
                            builder: (_) => Container(
                              padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 11),
                              decoration: BoxDecoration(color: c.bgInset, borderRadius: BorderRadius.circular(999)),
                              child: Text(
                                label,
                                style: czTextStyle(size: 11, weight: t.font.wSemi, color: c.textMid),
                              ),
                            ),
                          ),
                      ],
                    ),
                    if (widget.appearance case final appearance?) CzCard(child: appearance),
                  ],
                ),
                for (final (i, section) in sections.indexed) KeyedSubtree(key: _keys[i], child: section),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
