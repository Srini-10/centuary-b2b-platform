import 'package:flutter/material.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';
import 'cz_icon_button.dart';

class CzSearchBar extends StatefulWidget {
  const CzSearchBar({
    super.key,
    required this.controller,
    this.placeholder = 'Search',
    this.prominent = false,
    this.onChanged,
  });

  final TextEditingController controller;
  final String placeholder;
  final bool prominent;
  final ValueChanged<String>? onChanged;

  @override
  State<CzSearchBar> createState() => _CzSearchBarState();
}

class _CzSearchBarState extends State<CzSearchBar> {
  final _focus = FocusNode();

  @override
  void initState() {
    super.initState();
    _focus.addListener(() => setState(() {}));
    widget.controller.addListener(_changed);
  }

  void _changed() => setState(() {});

  @override
  void dispose() {
    widget.controller.removeListener(_changed);
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    // Prominent only changes the Modern theme: taller, rounder and lifted by the search shadow.
    final big = widget.prominent && t.misc.searchStyle == CzSearchStyle.prominent;
    final focused = _focus.hasFocus;
    return GestureDetector(
      onTap: _focus.requestFocus,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        height: big ? 42 : 44,
        padding: const EdgeInsets.only(left: 12),
        decoration: BoxDecoration(
          color: c.bgSurface,
          borderRadius: BorderRadius.circular(big ? 12 : t.radius.input),
          border: Border.all(color: focused ? c.primary : c.border),
          boxShadow: focused ? [BoxShadow(color: c.primaryTint, spreadRadius: 3)] : (big ? t.shadow.search : const []),
        ),
        child: Row(
          spacing: 8,
          children: [
            CzIcon(CzIcons.search, size: 15, color: c.textFaint),
            Expanded(
              child: TextField(
                controller: widget.controller,
                focusNode: _focus,
                onChanged: widget.onChanged,
                textInputAction: TextInputAction.search,
                style: czTextStyle(size: 14, weight: 400, color: c.text),
                cursorColor: c.primary,
                decoration: InputDecoration.collapsed(
                  hintText: widget.placeholder,
                  hintStyle: czTextStyle(size: 14, weight: 400, color: c.textFaint),
                ),
              ),
            ),
            if (widget.controller.text.isNotEmpty)
              CzIconButton(
                icon: CzIcons.x,
                label: 'Clear search',
                size: 13,
                onTap: () {
                  widget.controller.clear();
                  widget.onChanged?.call('');
                },
              )
            else
              const SizedBox(width: 4),
          ],
        ),
      ),
    );
  }
}
