import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';
import 'cz_button.dart';

// The product list's "ADD": the soft brand button on Professional, solid red on Modern.
class CzAddButton extends StatelessWidget {
  const CzAddButton({super.key, required this.onPressed, this.minWidth = 64});

  final VoidCallback onPressed;
  final double minWidth;

  @override
  Widget build(BuildContext context) => CzButton(
    label: 'ADD',
    size: CzButtonSize.sm,
    variant: context.cz.key == CzThemeKey.modern ? CzButtonVariant.primary : CzButtonVariant.secondary,
    minWidth: minWidth,
    letterSpacing: 0.48,
    onPressed: onPressed,
  );
}
