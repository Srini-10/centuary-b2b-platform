import 'package:flutter/widgets.dart';

import '../format/cz_format.dart';
import '../foundations/cz_icon.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';
import 'cz_badge.dart';

class CzTimelineStep {
  const CzTimelineStep({
    required this.state,
    required this.done,
    required this.current,
    this.at,
    this.notes = const [],
  });

  final String state;
  final bool done;
  final bool current;
  final DateTime? at;
  final List<String> notes;
}

// Modern fills completed nodes in brand red; Professional outlines them in the state colour.
class CzTimeline extends StatelessWidget {
  const CzTimeline({super.key, required this.steps, this.compact = false});

  final List<CzTimelineStep> steps;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final filled = t.misc.timelineNode == CzTimelineNode.filled;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final (i, step) in steps.indexed)
          Builder(
            builder: (context) {
              final style = czStatus['order']?[step.state];
              final colors = style == null ? null : (t.dark ? style.dark : style.light);
              final node = filled ? c.primary : (colors?.fg ?? c.textFaint);
              final last = i == steps.length - 1;
              final linked = step.done && i + 1 < steps.length && steps[i + 1].done;
              final size = step.current ? 26.0 : 22.0;
              return ConstrainedBox(
                constraints: BoxConstraints(minHeight: compact ? 40 : 48),
                child: IntrinsicHeight(
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    spacing: 12,
                    children: [
                      SizedBox(
                        width: 26,
                        child: Column(
                          children: [
                            Container(
                              width: size,
                              height: size,
                              margin: const EdgeInsets.only(top: 2),
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: step.done ? (filled ? node : c.bgSurface) : c.bgInset,
                                border: Border.all(color: step.done ? node : c.borderStrong, width: 2),
                                boxShadow: step.current
                                    ? [
                                        BoxShadow(
                                          color: filled ? c.primaryTint : (colors?.bg ?? c.bgInset),
                                          spreadRadius: 4,
                                        ),
                                      ]
                                    : null,
                              ),
                              child: style == null
                                  ? null
                                  : CzIcon(
                                      style.icon,
                                      size: step.current ? 13 : 11,
                                      color: step.done ? (filled ? CzExtra.white : node) : c.textFaint,
                                      stroke: CzStroke.bold,
                                    ),
                            ),
                            if (!last)
                              Expanded(
                                child: Opacity(
                                  opacity: filled ? 0.55 : 1,
                                  child: Container(
                                    width: 2,
                                    margin: const EdgeInsets.symmetric(vertical: 3),
                                    color: linked ? node : c.border,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                      Expanded(
                        child: Padding(
                          padding: EdgeInsets.only(bottom: last ? 0 : 10),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Padding(
                                padding: const EdgeInsets.only(top: 4),
                                child: Wrap(
                                  spacing: 8,
                                  crossAxisAlignment: WrapCrossAlignment.center,
                                  children: [
                                    Text(
                                      step.state,
                                      style: czTextStyle(
                                        size: 12.5,
                                        weight: step.current ? t.font.wBold : (step.done ? t.font.wSemi : t.font.wMed),
                                        color: step.done ? c.text : c.textFaint,
                                      ),
                                    ),
                                    if (step.current) const CzBadge('Current'),
                                  ],
                                ),
                              ),
                              if (step.at case final at?)
                                Padding(
                                  padding: const EdgeInsets.only(top: 1),
                                  child: Text(
                                    fmtDT(at),
                                    style: czTextStyle(size: 10.5, weight: 400, color: c.textSoft),
                                  ),
                                ),
                              for (final note in step.notes)
                                Container(
                                  margin: const EdgeInsets.only(top: 3),
                                  padding: const EdgeInsets.symmetric(vertical: 5, horizontal: 9),
                                  decoration: BoxDecoration(color: colors?.bg, borderRadius: BorderRadius.circular(7)),
                                  child: Text(
                                    note,
                                    style: czTextStyle(
                                      size: 11.5,
                                      weight: 400,
                                      color: colors?.fg ?? c.text,
                                      height: 1.45,
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
      ],
    );
  }
}
