import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

enum CzButtonVariant { primary, secondary, outline, ghost, destructive, dangerGhost }

// hero is the full-width "New order" button on the home screens (52 px, 15 px type).
enum CzButtonSize { sm, md, lg, hero }

class CzButton extends StatefulWidget {
  const CzButton({
    super.key,
    this.label,
    this.onPressed,
    this.variant = CzButtonVariant.primary,
    this.size = CzButtonSize.md,
    this.icon,
    this.iconRight,
    this.full = false,
    this.minWidth,
    this.letterSpacing,
  });

  final String? label;
  final VoidCallback? onPressed;
  final CzButtonVariant variant;
  final CzButtonSize size;
  final CzIcons? icon;
  final CzIcons? iconRight;
  final bool full;
  final double? minWidth;
  final double? letterSpacing;

  @override
  State<CzButton> createState() => _CzButtonState();
}

class _CzButtonState extends State<CzButton> {
  bool _down = false;

  void _press(bool down) {
    if (_down != down) setState(() => _down = down);
  }

  // Touch press shows the prototype's hover colour; Modern's primary darkens further as its :active state.
  (Color, Color, Color) _colors(CzTokens t) {
    final c = t.color;
    final modern = t.key == CzThemeKey.modern;
    const none = Colors.transparent;
    return switch (widget.variant) {
      CzButtonVariant.primary => (_down ? (modern ? c.primaryDown : c.primaryHover) : c.primary, c.onPrimary, none),
      CzButtonVariant.secondary when modern => (_down ? c.primarySoft : c.bgSurface, c.primary, c.primary),
      CzButtonVariant.secondary => (_down ? c.primaryTint : c.primarySoft, c.brandText, c.primarySoftBorder),
      CzButtonVariant.outline => (_down ? c.bgSubtle : c.bgSurface, c.text, c.borderStrong),
      CzButtonVariant.ghost => (_down ? c.bgInset : none, c.textMid, none),
      CzButtonVariant.destructive => (_down ? CzExtra.destructiveHover : c.error, CzExtra.white, none),
      CzButtonVariant.dangerGhost => (_down ? c.errorBg : none, c.error, none),
    };
  }

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final enabled = widget.onPressed != null;
    final (bg, fg, border) = _colors(t);
    final (height, padX, fontSize, iconSize) = switch (widget.size) {
      CzButtonSize.sm => (38.0, 12.0, 12.0, 14.0),
      CzButtonSize.md => (math.max(t.space.controlH, 44.0), t.space.controlPadX + 2, 13.0, 16.0),
      CzButtonSize.lg => (46.0, 24.0, 14.5, 18.0),
      CzButtonSize.hero => (52.0, 24.0, 15.0, 18.0),
    };
    final label = widget.label;
    return Semantics(
      button: true,
      enabled: enabled,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: enabled ? (_) => _press(true) : null,
        onTapUp: enabled ? (_) => _press(false) : null,
        onTapCancel: enabled ? () => _press(false) : null,
        onTap: widget.onPressed,
        child: Opacity(
          opacity: enabled ? 1 : 0.45,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 150),
            height: height,
            width: widget.full ? double.infinity : null,
            constraints: widget.minWidth == null ? null : BoxConstraints(minWidth: widget.minWidth!),
            padding: EdgeInsets.symmetric(horizontal: label == null ? (height - iconSize) / 2 : padX),
            decoration: BoxDecoration(
              color: bg,
              border: Border.all(color: border),
              borderRadius: BorderRadius.circular(t.radius.button),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              mainAxisAlignment: MainAxisAlignment.center,
              spacing: 7,
              children: [
                if (widget.icon case final icon?) CzIcon(icon, size: iconSize, color: fg),
                if (label != null)
                  Flexible(
                    child: Text(
                      label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: czTextStyle(
                        size: fontSize,
                        weight: t.font.wSemi,
                        color: fg,
                        letterSpacing: widget.letterSpacing,
                      ),
                    ),
                  ),
                if (widget.iconRight case final icon?) CzIcon(icon, size: iconSize, color: fg),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
