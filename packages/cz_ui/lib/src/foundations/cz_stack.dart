import 'package:flutter/widgets.dart';

class CzStack extends StatelessWidget {
  const CzStack({super.key, this.gap = 12, required this.children});

  final double gap;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: gap,
      children: children,
    );
  }
}
