import 'package:flutter/material.dart';

import '../components/cz_card.dart';
import '../format/cz_format.dart';
import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_logo.dart';
import '../foundations/cz_seller.dart';
import '../foundations/cz_woven_motif.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzAuthShell extends StatelessWidget {
  const CzAuthShell({super.key, required this.title, required this.sub, required this.child, this.now});

  final String title;
  final String sub;
  final Widget child;
  final DateTime? now;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final brand = Column(
      spacing: 10,
      children: [
        const CzLogo(size: 64),
        Text(
          title,
          textAlign: TextAlign.center,
          style: czTextStyle(size: t.typography.h1.size, weight: t.typography.h1.weight, color: c.text),
        ),
      ],
    );
    return AnnotatedRegion(
      value: czSystemBars(lightIcons: t.dark),
      child: Scaffold(
        backgroundColor: c.bgApp,
        body: SafeArea(
          child: LayoutBuilder(
            builder: (context, viewport) => SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              child: ConstrainedBox(
                constraints: BoxConstraints(minHeight: viewport.maxHeight - 48),
                child: Center(
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 370),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        brand,
                        const SizedBox(height: 3),
                        Text(
                          sub,
                          textAlign: TextAlign.center,
                          style: czTextStyle(size: 12.5, weight: 400, color: c.textSoft),
                        ),
                        const SizedBox(height: 7),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          spacing: 6,
                          children: [
                            CzIcon(CzIcons.calendarDays, size: 13, color: c.primary),
                            Text(
                              todayLine(now ?? DateTime.now()),
                              style: czTextStyle(size: 11.5, weight: t.font.wSemi, color: c.primary),
                            ),
                          ],
                        ),
                        // 22 plus the 3.5px the prototype's inline date row keeps below it for its 16px text line.
                        const SizedBox(height: 25.5),
                        CzCard(roomy: true, child: child),
                        if (t.misc.motif == CzMotif.woven)
                          const Padding(padding: EdgeInsets.fromLTRB(30, 18, 30, 0), child: CzWovenMotif()),
                        const SizedBox(height: 14),
                        Text(
                          '${CzSeller.name}\n${CzSeller.addr}\nGST NO: ${CzSeller.gstin}',
                          textAlign: TextAlign.center,
                          style: czTextStyle(size: 10.5, weight: 400, color: c.textFaint, height: 1.6),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
