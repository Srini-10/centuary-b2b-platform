import 'package:flutter/widgets.dart';

import '../components/cz_card.dart';
import '../components/cz_section_title.dart';

// A tight card of list rows under a section title, like the agent's "Order history".
class CzListCard extends StatelessWidget {
  const CzListCard({super.key, required this.title, required this.children});

  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return CzCard(
      pad: 6,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(padding: const EdgeInsets.fromLTRB(10, 8, 10, 2), child: CzSectionTitle(title, flush: true)),
          ...children,
        ],
      ),
    );
  }
}
