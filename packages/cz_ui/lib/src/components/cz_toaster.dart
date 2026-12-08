import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/semantics.dart';
import 'package:flutter/widgets.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

enum CzToastTone { ok, err, info }

void showCzToast(BuildContext context, String message, {CzToastTone tone = CzToastTone.ok}) =>
    context.findAncestorStateOfType<CzToasterState>()?.show(message, tone: tone);

// Toasts sit above the tab bar for 2.8 s: a dark pill on Professional, a white card on Modern.
class CzToaster extends StatefulWidget {
  const CzToaster({super.key, required this.child});

  final Widget child;

  @override
  State<CzToaster> createState() => CzToasterState();
}

class CzToasterState extends State<CzToaster> {
  final _toasts = <({int id, String message, CzToastTone tone})>[];
  var _next = 0;

  void show(String message, {CzToastTone tone = CzToastTone.ok}) {
    final id = ++_next;
    setState(() => _toasts.add((id: id, message: message, tone: tone)));
    SemanticsService.sendAnnouncement(View.of(context), message, Directionality.of(context));
    Timer(const Duration(milliseconds: 2800), () {
      if (mounted) setState(() => _toasts.removeWhere((toast) => toast.id == id));
    });
  }

  @override
  Widget build(BuildContext context) {
    final bottom = 70 + math.max<double>(14, MediaQuery.paddingOf(context).bottom);
    return Stack(
      children: [
        widget.child,
        Positioned(
          left: 14,
          right: 14,
          bottom: bottom,
          child: IgnorePointer(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              spacing: 8,
              children: [for (final toast in _toasts) _Toast(message: toast.message, tone: toast.tone)],
            ),
          ),
        ),
      ],
    );
  }
}

class _Toast extends StatelessWidget {
  const _Toast({required this.message, required this.tone});

  final String message;
  final CzToastTone tone;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final modern = t.key == CzThemeKey.modern;
    final (icon, iconColor) = switch (tone) {
      CzToastTone.ok => (CzIcons.checkCircle2, modern ? c.success : CzExtra.toastOk),
      CzToastTone.err => (CzIcons.alertTriangle, modern ? c.error : CzExtra.toastErr),
      CzToastTone.info => (CzIcons.info, modern ? c.info : CzExtra.toastInfo),
    };
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 15),
      decoration: BoxDecoration(
        color: modern ? c.bgSurface : c.toastBg,
        borderRadius: BorderRadius.circular(modern ? t.radius.card : t.radius.button + 2),
        border: modern ? Border.all(color: c.border) : null,
        boxShadow: t.shadow.pop,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 9,
        children: [
          CzIcon(icon, size: 15, color: iconColor),
          Flexible(
            child: Text(
              message,
              style: czTextStyle(
                size: 12.5,
                weight: modern ? t.font.wSemi : t.font.wMed,
                color: modern ? c.text : c.toastText,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
