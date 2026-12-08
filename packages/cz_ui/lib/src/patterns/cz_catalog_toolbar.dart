import 'package:flutter/widgets.dart';

import '../shell/cz_header_band.dart';
import '../theme/cz_theme.dart';

// The catalogue's pinned filters: search and widths on a band that takes Modern's header colour, then the category chips.
// The customer's band sits flush under the header with its shadow; the agent's is evenly padded.
class CzCatalogToolbar extends StatelessWidget {
  const CzCatalogToolbar({
    super.key,
    required this.search,
    required this.widths,
    required this.categories,
    this.agent = false,
  });

  final Widget search;
  final Widget widths;
  final Widget categories;
  final bool agent;

  @override
  Widget build(BuildContext context) {
    final side = context.cz.space.pagePad - 6;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        CzHeaderBand(
          padding: agent ? EdgeInsets.fromLTRB(side, 10, side, 10) : EdgeInsets.fromLTRB(side, 10, side, 0),
          solidPadding: agent ? null : EdgeInsets.fromLTRB(side, 0, side, 14),
          shadow: !agent,
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 9, children: [search, widths]),
        ),
        Padding(
          padding: agent ? EdgeInsets.fromLTRB(side, 8, side, 2) : EdgeInsets.fromLTRB(side + 2, 10, side + 2, 4),
          child: categories,
        ),
      ],
    );
  }
}
