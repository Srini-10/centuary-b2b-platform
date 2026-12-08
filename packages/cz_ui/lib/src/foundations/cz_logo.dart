import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

const czLogoImage = AssetImage('assets/brand/centuary_logo.jpg', package: 'cz_ui');

class CzLogo extends StatelessWidget {
  const CzLogo({super.key, this.size = 40, this.light = false});

  final double size;
  final bool light;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: context.cz.color.primary,
        borderRadius: BorderRadius.circular(math.max(8, size * 0.22)),
        border: light ? Border.all(color: CzExtra.onDarkBorder) : null,
      ),
      child: Transform.scale(
        scale: 1.02,
        child: const Image(
          image: czLogoImage,
          fit: BoxFit.cover,
          filterQuality: FilterQuality.medium,
          semanticLabel: 'Centuary logo',
        ),
      ),
    );
  }
}
