import 'package:flutter/widgets.dart';

// Caps a line of copy at a reading width, like the prototype's centred success notes (max-width 260).
class CzMeasure extends StatelessWidget {
  const CzMeasure({super.key, required this.width, required this.child});

  final double width;
  final Widget child;

  @override
  Widget build(BuildContext context) => ConstrainedBox(
    constraints: BoxConstraints(maxWidth: width),
    child: child,
  );
}
