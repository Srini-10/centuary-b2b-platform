import 'package:flutter/widgets.dart';

// Shared tap handling: press state for feedback, button semantics, and no ripple (the prototype is ink-free).
class CzPressable extends StatefulWidget {
  const CzPressable({
    super.key,
    required this.builder,
    this.onTap,
    this.label,
    this.selected,
    this.checked,
    this.button = true,
  });

  final Widget Function(bool pressed) builder;
  final VoidCallback? onTap;
  final String? label;
  final bool? selected;
  final bool? checked;
  final bool button;

  @override
  State<CzPressable> createState() => _CzPressableState();
}

class _CzPressableState extends State<CzPressable> {
  bool _pressed = false;

  void _set(bool pressed) {
    if (_pressed != pressed) setState(() => _pressed = pressed);
  }

  @override
  Widget build(BuildContext context) {
    final enabled = widget.onTap != null;
    return Semantics(
      button: widget.button,
      enabled: enabled,
      label: widget.label,
      selected: widget.selected,
      checked: widget.checked,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: enabled ? (_) => _set(true) : null,
        onTapUp: enabled ? (_) => _set(false) : null,
        onTapCancel: enabled ? () => _set(false) : null,
        onTap: widget.onTap,
        child: widget.builder(_pressed),
      ),
    );
  }
}
