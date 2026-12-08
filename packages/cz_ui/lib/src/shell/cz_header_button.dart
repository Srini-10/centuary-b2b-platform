import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';

class CzHeaderButton extends StatefulWidget {
  const CzHeaderButton({super.key, required this.icon, required this.label, required this.onTap});

  final CzIcons icon;
  final String label;
  final VoidCallback onTap;

  @override
  State<CzHeaderButton> createState() => _CzHeaderButtonState();
}

class _CzHeaderButtonState extends State<CzHeaderButton> {
  bool _down = false;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: widget.label,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: (_) => setState(() => _down = true),
        onTapUp: (_) => setState(() => _down = false),
        onTapCancel: () => setState(() => _down = false),
        onTap: widget.onTap,
        child: SizedBox.square(
          dimension: 44,
          child: Center(
            child: Opacity(
              opacity: _down ? 0.55 : 1,
              child: CzIcon(widget.icon, size: 16, color: context.cz.color.headerText),
            ),
          ),
        ),
      ),
    );
  }
}
