import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../foundations/cz_dashed.dart';
import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';

// A product photo decoded at the size it is shown, with the striped placeholder until it loads, if it fails, or when the
// product has no photo.
class CzProductImage extends StatelessWidget {
  const CzProductImage({super.key, this.height = 110, this.width = double.infinity, this.url, this.decodeWidth});

  final double height;
  final double width;
  final String? url;
  // The logical width the photo shows at when [width] is left to the parent (a catalogue tile); defaults to the screen.
  final double? decodeWidth;

  // Phone uploads can be 12 MP; nothing on a phone screen needs more than this many pixels on a side.
  static const _maxDecode = 1600;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final radius = BorderRadius.circular(t.radius.image);
    if (url case final url?) {
      final placeholder = _placeholder(context);
      final boxWidth = width.isFinite ? width : (decodeWidth ?? MediaQuery.sizeOf(context).width);
      // A square bound on the longer box side keeps BoxFit.cover sharp for landscape and portrait photos alike, without
      // decoding the full camera resolution (no LayoutBuilder: cards are measured intrinsically).
      final bound = (math.max(boxWidth, height) * MediaQuery.devicePixelRatioOf(context)).ceil().clamp(1, _maxDecode);
      return ClipRRect(
        borderRadius: radius,
        child: Image(
          image: ResizeImage(NetworkImage(url), width: bound, height: bound, policy: ResizeImagePolicy.fit),
          height: height,
          width: width,
          fit: BoxFit.cover,
          frameBuilder: (_, child, frame, synchronous) => frame == null && !synchronous ? placeholder : child,
          errorBuilder: (_, _, _) => placeholder,
        ),
      );
    }
    return _placeholder(context);
  }

  Widget _placeholder(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return SizedBox(
      height: height,
      width: width,
      child: CustomPaint(
        painter: _Stripes(c.bgInset, c.bgSubtle, t.radius.image),
        foregroundPainter: CzDashedPainter(color: c.borderStrong, radius: t.radius.image),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          spacing: 4,
          children: [
            CzIcon(CzIcons.image, size: math.min(22, height * 0.24), color: c.textFaint),
            Text('fabric photo', style: czMonoStyle(size: 9.5, color: c.textFaint)),
          ],
        ),
      ),
    );
  }
}

class _Stripes extends CustomPainter {
  const _Stripes(this.a, this.b, this.radius);

  final Color a;
  final Color b;
  final double radius;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.clipRRect(RRect.fromRectAndRadius(Offset.zero & size, Radius.circular(radius)));
    canvas.drawColor(b, BlendMode.src);
    final paint = Paint()..color = a;
    // repeating-linear-gradient(45deg, a 0 10px, b 10px 20px): 10px bands every 20px across the diagonal.
    const period = 20 * 1.41421356;
    for (var d = -size.height; d < size.width; d += period) {
      final path = Path()
        ..moveTo(d, 0)
        ..lineTo(d + size.height, size.height)
        ..lineTo(d + size.height + period / 2, size.height)
        ..lineTo(d + period / 2, 0)
        ..close();
      canvas.drawPath(path, paint);
    }
  }

  @override
  bool shouldRepaint(_Stripes old) => old.a != a || old.b != b;
}
