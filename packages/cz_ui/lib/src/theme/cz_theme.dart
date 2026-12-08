import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'cz_tokens.g.dart';

const czFontFamily = 'packages/cz_ui/Inter';

extension CzThemeContext on BuildContext {
  CzTokens get cz => Theme.of(this).extension<CzTokens>()!;
}

abstract final class CzTheme {
  static ThemeData data(CzTokens t) {
    final c = t.color;
    final brightness = t.dark ? Brightness.dark : Brightness.light;
    return ThemeData(
      brightness: brightness,
      fontFamily: czFontFamily,
      scaffoldBackgroundColor: c.bgApp,
      canvasColor: c.bgApp,
      colorScheme: ColorScheme(
        brightness: brightness,
        primary: c.primary,
        onPrimary: c.onPrimary,
        secondary: c.primary,
        onSecondary: c.onPrimary,
        error: c.error,
        onError: CzExtra.white,
        surface: c.bgSurface,
        onSurface: c.text,
      ),
      splashFactory: NoSplash.splashFactory,
      highlightColor: Colors.transparent,
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: c.primary,
        selectionColor: c.primaryTint,
        selectionHandleColor: c.primary,
      ),
      extensions: [t],
    );
  }
}

// Chrome's line-height normal: the font's hhea ascent and descent (per 2048 units), each rounded to whole pixels.
double _normalHeight(double size, int ascent, int descent) =>
    ((size * ascent / 2048).roundToDouble() + (size * descent / 2048).roundToDouble()) / size;

double czNormalHeight(double size) => _normalHeight(size, 1984, 494);

// Weight rides the variable font's wght axis; a bolder fontWeight would make the engine fake-bold the 400 face.
TextStyle czTextStyle({
  required double size,
  required int weight,
  required Color color,
  double? height,
  double? letterSpacing,
}) => TextStyle(
  fontFamily: czFontFamily,
  fontSize: size,
  fontWeight: FontWeight.normal,
  fontVariations: [FontVariation.weight(weight.toDouble())],
  color: color,
  // Left unset, Material's bodyMedium height 1.43 and 0.25 tracking would leak in.
  height: height ?? czNormalHeight(size),
  letterSpacing: letterSpacing ?? 0,
  leadingDistribution: TextLeadingDistribution.even,
);

// Spec pills and code-like figures; Menlo (what the prototype's ui-monospace renders as) on iOS, the platform monospace on Android.
TextStyle czMonoStyle({required double size, required Color color}) => TextStyle(
  fontFamily: 'Menlo',
  fontFamilyFallback: const ['monospace', 'Courier'],
  fontSize: size,
  color: color,
  height: _normalHeight(size, 1901, 483),
  letterSpacing: 0,
  leadingDistribution: TextLeadingDistribution.even,
);

SystemUiOverlayStyle czSystemBars({required bool lightIcons}) =>
    (lightIcons ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark).copyWith(
      statusBarColor: Colors.transparent,
      systemNavigationBarColor: Colors.transparent,
      systemNavigationBarContrastEnforced: false,
    );
