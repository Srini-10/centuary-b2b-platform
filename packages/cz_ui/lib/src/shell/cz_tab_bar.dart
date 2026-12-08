import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzTab {
  const CzTab({required this.icon, required this.label, this.badge = 0});

  final CzIcons icon;
  final String label;
  final int badge;
}

class CzTabBar extends StatelessWidget {
  const CzTabBar({super.key, required this.tabs, required this.index, required this.onTap});

  final List<CzTab> tabs;
  final int index;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    return Container(
      padding: EdgeInsets.fromLTRB(4, 6, 4, math.max(14, MediaQuery.paddingOf(context).bottom)),
      decoration: BoxDecoration(
        color: t.color.tabBarBg,
        border: Border(top: BorderSide(color: t.color.border)),
      ),
      child: Row(
        children: [
          for (final (i, tab) in tabs.indexed)
            Expanded(
              child: _TabItem(tab: tab, on: i == index, onTap: () => onTap(i)),
            ),
        ],
      ),
    );
  }
}

class _TabItem extends StatelessWidget {
  const _TabItem({required this.tab, required this.on, required this.onTap});

  final CzTab tab;
  final bool on;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final color = on ? c.tabActive : c.tabIdle;
    return Semantics(
      button: true,
      selected: on,
      label: tab.badge > 0 ? '${tab.label}, ${tab.badge}' : tab.label,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 5),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            spacing: 3,
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    CzIcon(tab.icon, size: 21, color: color, stroke: on ? CzStroke.bold : CzStroke.regular),
                    if (tab.badge > 0) Positioned(top: -4, right: -10, child: _Badge(count: tab.badge)),
                  ],
                ),
              ),
              Text(
                tab.label,
                maxLines: 1,
                style: czTextStyle(size: 10, weight: on ? t.font.wBold : t.font.wMed, color: color),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Badge extends StatelessWidget {
  const _Badge({required this.count});

  final int count;

  @override
  Widget build(BuildContext context) {
    final c = context.cz.color;
    return Container(
      constraints: const BoxConstraints(minWidth: 16),
      height: 16,
      padding: const EdgeInsets.symmetric(horizontal: 4),
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: c.primary,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: c.tabBarBg, width: 2),
      ),
      child: Text('$count', style: czTextStyle(size: 9.5, weight: 800, color: CzExtra.white, height: 1)),
    );
  }
}
