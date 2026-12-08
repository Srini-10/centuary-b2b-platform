import 'package:flutter/widgets.dart';

import '../components/cz_button.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';

// A large primary button that floats over a list with the cart-bar shadow (the agent's "View cart").
class CzFloatingButton extends StatelessWidget {
  const CzFloatingButton({super.key, required this.label, required this.onPressed, this.icon});

  final String label;
  final VoidCallback onPressed;
  final CzIcons? icon;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    return DecoratedBox(
      decoration: BoxDecoration(borderRadius: BorderRadius.circular(t.radius.button), boxShadow: t.shadow.cartBar),
      child: CzButton(label: label, icon: icon, size: CzButtonSize.lg, full: true, onPressed: onPressed),
    );
  }
}
