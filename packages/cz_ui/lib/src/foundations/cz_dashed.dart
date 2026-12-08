import 'dart:ui';

import 'package:flutter/widgets.dart';

// CSS draws `1px dashed` borders; Flutter has no dashed stroke, so the path is cut into dashes here.
class CzDashedPainter extends CustomPainter {
  const CzDashedPainter({required this.color, this.radius = 0, this.line = false, this.dash = 4, this.gap = 3});

  final Color color;
  final double radius;
  final bool line;
  final double dash;
  final double gap;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    final path = line
        ? (Path()
            ..moveTo(0, size.height - 0.5)
            ..lineTo(size.width, size.height - 0.5))
        : (Path()..addRRect(RRect.fromRectAndRadius(Offset.zero & size, Radius.circular(radius)).deflate(0.5)));
    for (final PathMetric metric in path.computeMetrics()) {
      for (var d = 0.0; d < metric.length; d += dash + gap) {
        canvas.drawPath(metric.extractPath(d, d + dash), paint);
      }
    }
  }

  @override
  bool shouldRepaint(CzDashedPainter old) => old.color != color || old.radius != radius || old.line != line;
}
