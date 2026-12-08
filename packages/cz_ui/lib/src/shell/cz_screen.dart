import 'package:flutter/material.dart';

import '../components/cz_toaster.dart';
import '../foundations/cz_page.dart';
import '../theme/cz_theme.dart';
import 'cz_mobile_header.dart';

// The shape of every mobile screen: header, an optional pinned toolbar (tabs, search), the scrolling page, and an optional
// footer (the cart's place-order bar) or floating overlay (the agent's "View cart" button).
class CzScreen extends StatelessWidget {
  const CzScreen({
    super.key,
    required this.header,
    required this.children,
    this.gap = 12,
    this.toolbar,
    this.toolbarPadding,
    this.padding,
    this.footer,
    this.overlay,
    this.overlayBottom = 7,
    this.onRefresh,
  });

  final CzMobileHeader header;
  final List<Widget> children;
  final double gap;
  final Widget? toolbar;
  final EdgeInsets? toolbarPadding;
  final EdgeInsets? padding;
  final Widget? footer;
  final Widget? overlay;
  final double overlayBottom;
  final Future<void> Function()? onRefresh;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final side = t.space.pagePad - 6;
    Widget page = CzPage(
      gap: gap,
      padding: padding ?? (toolbar == null ? null : EdgeInsets.fromLTRB(side, 12, side, t.space.pagePad)),
      refreshable: onRefresh != null,
      children: children,
    );
    if (onRefresh case final refresh?) {
      page = RefreshIndicator(
        // A failed pull ends the spinner with a toast; the stale data stays on screen.
        onRefresh: () async {
          try {
            await refresh();
          } catch (_) {
            if (context.mounted) {
              showCzToast(context, "Couldn't refresh. Try again in a moment.", tone: CzToastTone.err);
            }
          }
        },
        color: t.color.primary,
        backgroundColor: t.color.bgSurface,
        child: page,
      );
    }
    if (overlay case final overlay?) {
      page = Stack(
        children: [
          Positioned.fill(child: page),
          Positioned(left: 14, right: 14, bottom: overlayBottom, child: overlay),
        ],
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        header,
        if (toolbar case final toolbar?)
          Padding(padding: toolbarPadding ?? EdgeInsets.fromLTRB(side, 10, side, 0), child: toolbar),
        Expanded(child: page),
        if (footer case final footer?)
          Container(
            padding: EdgeInsets.fromLTRB(side, 10, side, 14),
            decoration: BoxDecoration(
              color: t.color.bgSurface,
              border: Border(top: BorderSide(color: t.color.border)),
            ),
            child: footer,
          ),
      ],
    );
  }
}
