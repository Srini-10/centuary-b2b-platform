import 'package:flutter/widgets.dart';

import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzWovenMotif extends StatelessWidget {
  const CzWovenMotif({super.key, this.sample = false});

  // The Design System shows the Professional signature under any theme.
  final bool sample;

  @override
  Widget build(BuildContext context) {
    final t = sample ? CzTokens.professionalLight : context.cz;
    if (t.misc.motif != CzMotif.woven) return const SizedBox.shrink();
    return Opacity(
      opacity: 0.55,
      child: SizedBox(
        height: 5,
        width: double.infinity,
        child: CustomPaint(painter: _WovenPainter(t.color.primarySoftBorder, t.color.border)),
      ),
    );
  }
}

class _WovenPainter extends CustomPainter {
  const _WovenPainter(this.warp, this.weft);

  final Color warp;
  final Color weft;

  @override
  void paint(Canvas canvas, Size size) {
    final weftPaint = Paint()..color = weft;
    for (var y = size.height; y > 0; y -= 4) {
      canvas.drawRect(Rect.fromLTWH(0, y - 1, size.width, 1), weftPaint);
    }
    final warpPaint = Paint()..color = warp;
    for (var x = 0.0; x < size.width; x += 9) {
      canvas.drawRect(Rect.fromLTWH(x, 0, 3, size.height), warpPaint);
    }
  }

  @override
  bool shouldRepaint(_WovenPainter old) => old.warp != warp || old.weft != weft;
}
