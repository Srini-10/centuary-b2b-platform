import 'package:flutter/material.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';
import 'cz_icon_button.dart';

// Phones always get the prototype's modal as a bottom sheet: header with icon and close, scrolling body, optional footer.
Future<T?> showCzSheet<T>(
  BuildContext context, {
  required String title,
  CzIcons? icon,
  required WidgetBuilder builder,
  WidgetBuilder? footer,
}) => presentCzSheet<T>(
  context,
  (context) => CzSheet(title: title, icon: icon, footer: footer?.call(context), child: builder(context)),
);

// For sheets that keep their own state across body and footer: the builder returns the whole CzSheet.
Future<T?> presentCzSheet<T>(BuildContext context, WidgetBuilder builder) => showModalBottomSheet<T>(
  context: context,
  // Over the tab bar too, as the prototype's modal covers the whole phone.
  useRootNavigator: true,
  isScrollControlled: true,
  backgroundColor: Colors.transparent,
  barrierColor: CzExtra.scrim,
  elevation: 0,
  builder: builder,
);

class CzSheet extends StatelessWidget {
  const CzSheet({super.key, required this.title, this.icon, this.footer, this.actions, required this.child});

  final String title;
  final CzIcons? icon;
  final Widget? footer;
  // The prototype's modal footer: buttons at the right, 9 apart.
  final List<Widget>? actions;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final media = MediaQuery.of(context);
    final bottom = media.padding.bottom;
    final footer =
        this.footer ??
        (actions == null
            ? null
            : Wrap(alignment: WrapAlignment.end, spacing: 9, runSpacing: 8, children: actions!));
    return Padding(
      padding: EdgeInsets.only(bottom: media.viewInsets.bottom),
      child: Align(
        alignment: Alignment.bottomCenter,
        child: ConstrainedBox(
          constraints: BoxConstraints(maxWidth: 560, maxHeight: media.size.height * 0.94),
          child: Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: c.bgSurface,
            borderRadius: BorderRadius.vertical(top: Radius.circular(t.radius.modal)),
            boxShadow: t.shadow.modal,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: EdgeInsets.symmetric(vertical: 14, horizontal: t.space.cardPad),
                decoration: BoxDecoration(
                  border: Border(bottom: BorderSide(color: c.border)),
                ),
                child: Row(
                  spacing: 10,
                  children: [
                    if (icon case final icon?) CzIcon(icon, size: 18, color: c.primary),
                    Expanded(
                      child: Text(
                        title,
                        style: czTextStyle(size: t.typography.h3.size, weight: t.typography.h3.weight, color: c.text),
                      ),
                    ),
                    CzIconButton(icon: CzIcons.x, label: 'Close', onTap: () => Navigator.of(context).pop()),
                  ],
                ),
              ),
              Flexible(
                child: SingleChildScrollView(
                  padding: EdgeInsets.fromLTRB(
                    t.space.cardPad,
                    t.space.cardPad,
                    t.space.cardPad,
                    t.space.cardPad + (footer == null ? bottom : 0),
                  ),
                  child: child,
                ),
              ),
              if (footer case final footer?)
                Container(
                  padding: EdgeInsets.fromLTRB(t.space.cardPad, 12, t.space.cardPad, 12 + bottom),
                  decoration: BoxDecoration(
                    color: c.bgSubtle,
                    border: Border(top: BorderSide(color: c.border)),
                  ),
                  child: footer,
                ),
            ],
          ),
        ),
        ),
      ),
    );
  }
}
