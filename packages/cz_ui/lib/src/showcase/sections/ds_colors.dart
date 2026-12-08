import 'package:flutter/widgets.dart';

import '../../components/cz_section_title.dart';
import '../../theme/cz_theme.dart';
import '../../theme/cz_tokens.g.dart';
import '../ds_parts.dart';

class DsColors extends StatelessWidget {
  const DsColors({super.key});

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    Widget group(String title, List<Widget> swatches) => Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        CzSectionTitle(title),
        Wrap(spacing: 10, runSpacing: 10, children: swatches),
      ],
    );
    return DsSection(
      number: '02',
      title: 'Colors',
      sub: const Text('Tap any swatch to copy its hex.'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 18,
        children: [
          group('Brand red scale', [for (final e in czBrand.entries) DsSwatch(color: e.value, name: 'red-${e.key}')]),
          group('Warm neutrals', [
            for (final e in czNeutral.entries) DsSwatch(color: e.value, name: 'neutral-${e.key}'),
          ]),
          group('Surfaces & lines — ${t.name} theme', [
            DsSwatch(color: c.bgApp, name: 'bgApp'),
            DsSwatch(color: c.bgSurface, name: 'bgSurface'),
            DsSwatch(color: c.bgSubtle, name: 'bgSubtle'),
            DsSwatch(color: c.bgInset, name: 'bgInset'),
            DsSwatch(color: c.border, name: 'border'),
            DsSwatch(color: c.borderStrong, name: 'borderStrong'),
            DsSwatch(color: c.headerBg, name: 'headerBg'),
            DsSwatch(color: c.navActiveBg, name: 'navActiveBg'),
          ]),
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              group('Semantic', [
                DsSwatch(color: c.success, name: 'Success'),
                DsSwatch(color: c.successBg, name: 'Success bg'),
                DsSwatch(color: c.pending, name: 'Pending / warning'),
                DsSwatch(color: c.pendingBg, name: 'Pending / warning bg'),
                DsSwatch(color: c.info, name: 'Info'),
                DsSwatch(color: c.infoBg, name: 'Info bg'),
                DsSwatch(color: c.error, name: 'Error / destructive'),
                DsSwatch(color: c.errorBg, name: 'Error / destructive bg'),
              ]),
              const SizedBox(height: 8),
              Text(
                'Success is always green, pending amber, info blue — never red. Red is reserved for brand and (deeper tone) errors.',
                style: czTextStyle(size: 11.5, weight: 400, color: c.textSoft),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
