import 'package:flutter/material.dart';

import '../foundations/cz_logo.dart';
import '../foundations/cz_seller.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

class CzSplash extends StatefulWidget {
  const CzSplash({super.key});

  @override
  State<CzSplash> createState() => _CzSplashState();
}

class _CzSplashState extends State<CzSplash> with TickerProviderStateMixin {
  // Timings mirror the prototype keyframes: pop 0.75s, text fade 0.7s after 0.28s, pulse 2.1s, bar 1.15s.
  late final _intro = AnimationController(vsync: this, duration: const Duration(milliseconds: 980));
  late final _pulse = AnimationController(vsync: this, duration: const Duration(milliseconds: 2100));
  late final _slide = AnimationController(vsync: this, duration: const Duration(milliseconds: 1150));
  late final _pop = CurvedAnimation(
    parent: _intro,
    curve: const Interval(0, 0.75 / 0.98, curve: Cubic(0.16, 1, 0.3, 1)),
  );
  late final _fade = CurvedAnimation(
    parent: _intro,
    curve: const Interval(0.28 / 0.98, 1, curve: Curves.ease),
  );
  late final _wave = CurvedAnimation(
    parent: _pulse,
    curve: const Interval(0, 0.7, curve: Cubic(0.4, 0, 0.2, 1)),
  );
  late final _bar = CurvedAnimation(parent: _slide, curve: Curves.easeInOut);
  bool _still = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    if (_still) {
      _intro.value = 1;
    } else if (!_intro.isAnimating && _intro.value == 0) {
      _intro.forward();
      _pulse.repeat();
      _slide.repeat();
    }
  }

  @override
  void dispose() {
    _intro.dispose();
    _pulse.dispose();
    _slide.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return AnnotatedRegion(
      value: czSystemBars(lightIcons: t.dark),
      child: ColoredBox(
        color: c.bgApp,
        child: Semantics(
          label: 'Loading',
          liveRegion: true,
          child: Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              spacing: 18,
              children: [
                Stack(
                  alignment: Alignment.center,
                  clipBehavior: Clip.none,
                  children: [
                    if (!_still)
                      AnimatedBuilder(
                        animation: _wave,
                        builder: (context, _) => Opacity(
                          opacity: 0.22 * (1 - _wave.value),
                          child: Transform.scale(
                            scale: 0.86 + 0.39 * _wave.value,
                            child: Container(
                              width: 108,
                              height: 108,
                              decoration: BoxDecoration(color: c.primary, borderRadius: BorderRadius.circular(30)),
                            ),
                          ),
                        ),
                      ),
                    AnimatedBuilder(
                      animation: _pop,
                      builder: (context, child) {
                        final p = _pop.value;
                        final scale = 0.72 + 0.28 * p;
                        return Opacity(
                          opacity: p,
                          child: Transform(
                            alignment: Alignment.center,
                            transform: Matrix4.diagonal3Values(scale, scale, 1)
                              ..translateByDouble(0, 10 * (1 - p), 0, 1),
                            child: child,
                          ),
                        );
                      },
                      child: Container(
                        width: 74,
                        height: 74,
                        clipBehavior: Clip.antiAlias,
                        decoration: BoxDecoration(
                          color: c.primary,
                          borderRadius: BorderRadius.circular(20),
                          boxShadow: CzExtra.shadowSplash,
                        ),
                        child: Transform.scale(
                          scale: 1.12,
                          child: const Image(
                            image: czLogoImage,
                            fit: BoxFit.cover,
                            filterQuality: FilterQuality.medium,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
                AnimatedBuilder(
                  animation: _fade,
                  builder: (context, child) => Opacity(
                    opacity: _fade.value,
                    child: Transform.translate(offset: Offset(0, 6 * (1 - _fade.value)), child: child),
                  ),
                  child: Column(
                    children: [
                      Text(
                        'Centuary B2B Ordering Platform',
                        textAlign: TextAlign.center,
                        style: czTextStyle(size: 15, weight: 700, color: c.text, letterSpacing: 0.15),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        CzSeller.name,
                        textAlign: TextAlign.center,
                        style: czTextStyle(size: 11.5, weight: 400, color: c.textSoft),
                      ),
                    ],
                  ),
                ),
                ClipRRect(
                  borderRadius: BorderRadius.circular(999),
                  child: Container(
                    width: 132,
                    height: 3,
                    color: c.border,
                    alignment: Alignment.centerLeft,
                    child: _still
                        ? null
                        : AnimatedBuilder(
                            animation: _bar,
                            builder: (context, _) => Transform.translate(
                              offset: Offset(132 * 0.4 * (-1.1 + 4.7 * _bar.value), 0),
                              child: Container(
                                width: 132 * 0.4,
                                decoration: BoxDecoration(color: c.primary, borderRadius: BorderRadius.circular(999)),
                              ),
                            ),
                          ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
