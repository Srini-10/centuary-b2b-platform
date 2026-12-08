import 'package:flutter/material.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';
import 'cz_button.dart';
import 'cz_icon_button.dart';

// Centred like the prototype's confirm (width 400); resolves true only when confirmed.
Future<bool> showCzConfirm(
  BuildContext context, {
  required String title,
  required String body,
  String confirmLabel = 'Confirm',
  bool danger = false,
}) async {
  final confirmed = await showDialog<bool>(
    context: context,
    barrierColor: CzExtra.scrim,
    builder: (context) {
      final t = context.cz;
      final c = t.color;
      return Dialog(
        backgroundColor: Colors.transparent,
        elevation: 0,
        insetPadding: const EdgeInsets.all(18),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 400),
          child: Container(
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              color: c.bgSurface,
              borderRadius: BorderRadius.circular(t.radius.modal),
              boxShadow: t.shadow.modal,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  padding: EdgeInsets.fromLTRB(t.space.cardPad, 4, 4, 4),
                  decoration: BoxDecoration(
                    border: Border(bottom: BorderSide(color: c.border)),
                  ),
                  child: Row(
                    spacing: 10,
                    children: [
                      CzIcon(danger ? CzIcons.alertTriangle : CzIcons.info, size: 18, color: c.primary),
                      Expanded(
                        child: Text(
                          title,
                          style: czTextStyle(size: t.typography.h3.size, weight: t.typography.h3.weight, color: c.text),
                        ),
                      ),
                      CzIconButton(icon: CzIcons.x, label: 'Close', onTap: () => Navigator.of(context).pop(false)),
                    ],
                  ),
                ),
                Padding(
                  padding: EdgeInsets.all(t.space.cardPad),
                  child: Text(body, style: czTextStyle(size: 13.5, weight: 400, color: c.textMid, height: 1.55)),
                ),
                Container(
                  padding: EdgeInsets.symmetric(vertical: 12, horizontal: t.space.cardPad),
                  decoration: BoxDecoration(
                    color: c.bgSubtle,
                    border: Border(top: BorderSide(color: c.border)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    spacing: 9,
                    children: [
                      CzButton(
                        label: 'Cancel',
                        variant: CzButtonVariant.ghost,
                        onPressed: () => Navigator.of(context).pop(false),
                      ),
                      CzButton(
                        label: confirmLabel,
                        variant: danger ? CzButtonVariant.destructive : CzButtonVariant.primary,
                        onPressed: () => Navigator.of(context).pop(true),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    },
  );
  return confirmed ?? false;
}
