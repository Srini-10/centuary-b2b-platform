import 'package:centuary/app.dart';
import 'package:centuary/core/router/router.dart';
import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fixture_app.dart';

// Renders the main customer and agent screens from recorded API responses on small to tablet screens, at the default
// and the app's largest text size, and fails on any layout overflow, build exception, clipped text or a product-card
// stepper that leaves its card (drawn there, but not tappable).
const _sizes = [Size(320, 568), Size(360, 800), Size(412, 915), Size(768, 1024)];
const _scales = [1.0, 1.3];

List<String> _routes(Fixture f) {
  final product = (f.body('GET /v1/catalog')['products']! as List<Object?>).cast<Map<String, Object?>>().first['id'];
  String recorded(String prefix) => f.responses.keys.firstWhere((k) => k.startsWith('GET $prefix')).split(' ').last;
  if (f.agent) {
    return [
      '/a/home',
      '/a/products',
      '/a/products/$product',
      '/a/cart',
      '/a/orders',
      recorded('/v1/me/orders/').replaceFirst('/v1/me/orders/', '/a/orders/'),
      for (final tab in ['customers', 'samples', 'invoices', 'outstanding', 'profile']) '/a/account?tab=$tab',
      recorded('/v1/me/customers/').replaceFirst('/v1/me/customers/', '/a/account/customers/'),
    ];
  }
  return [
    '/c/home',
    '/c/products',
    '/c/products/$product',
    '/c/cart',
    '/c/orders',
    recorded('/v1/me/orders/').replaceFirst('/v1/me/orders/', '/c/orders/'),
    '/c/account',
    '/c/account/invoices',
    '/c/account/outstanding',
    '/c/account/samples',
  ];
}

Future<void> _settle(WidgetTester tester) async {
  for (var i = 0; i < 12; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

// Text cut off without an ellipsis: wider than its box on one line, or taller than its box (fixed-height chips).
List<String> _clippedText(WidgetTester tester) => [
  for (final element in find.byType(RichText).evaluate())
    if (element.renderObject case final RenderParagraph p
        when p.hasSize && p.overflow != TextOverflow.ellipsis && p.overflow != TextOverflow.fade)
      if ((!p.softWrap || p.maxLines == 1) && p.getMaxIntrinsicWidth(double.infinity) > p.size.width + 1)
        'clipped text (width): "${p.text.toPlainText()}" needs '
            '${p.getMaxIntrinsicWidth(double.infinity).toStringAsFixed(1)} of ${p.size.width.toStringAsFixed(1)}'
      else if (p.getMaxIntrinsicHeight(p.size.width) > p.size.height + 1)
        'clipped text (height): "${p.text.toPlainText()}" needs '
            '${p.getMaxIntrinsicHeight(p.size.width).toStringAsFixed(1)} of ${p.size.height.toStringAsFixed(1)}',
];

// A control painted outside its card can't be tapped there.
List<String> _escapedSteppers(WidgetTester tester) {
  final problems = <String>[];
  for (final element in find.byType(CzStepper).evaluate()) {
    final card = find.ancestor(of: find.byWidget(element.widget), matching: find.byType(CzCard)).evaluate();
    if (card.isEmpty) continue;
    final stepper = tester.getRect(find.byWidget(element.widget));
    final bounds = tester.getRect(find.byWidget(card.first.widget));
    if (stepper.left < bounds.left - 0.5 || stepper.right > bounds.right + 0.5) {
      problems.add(
        'stepper ${stepper.left.toStringAsFixed(1)}–${stepper.right.toStringAsFixed(1)} leaves its card '
        '${bounds.left.toStringAsFixed(1)}–${bounds.right.toStringAsFixed(1)}',
      );
    }
  }
  return problems;
}

String _describe(FlutterErrorDetails details) {
  final lines = details.toString().split('\n');
  final culprit = lines.indexWhere((l) => l.contains('relevant error-causing widget'));
  return [
    details.exceptionAsString().split('\n').first,
    if (culprit >= 0)
      ...lines
          .skip(culprit + 1)
          .take(2)
          .map((l) => l.trim().replaceFirst(RegExp(r'file://\S*/(?=(packages|apps)/)'), '')),
  ].join(' @ ');
}

void main() {
  setUpAll(loadAppFonts);

  final fixtures = [
    for (final role in ['customer', 'agent']) ...[
      ('$role (recorded)', Fixture.load(role)),
      ('$role (filled cart)', Fixture.load(role).withFilledCart()),
    ],
  ];

  for (final (name, fixture) in fixtures) {
    for (final theme in [CzThemeKey.professional, CzThemeKey.modern]) {
      for (final size in _sizes) {
        for (final scale in _scales) {
          testWidgets('$name, ${theme.name}, at ${size.width.toInt()}x${size.height.toInt()}, text ×$scale', (
            tester,
          ) async {
            tester.view
              ..physicalSize = size
              ..devicePixelRatio = 1;
            tester.platformDispatcher.textScaleFactorTestValue = scale;
            addTearDown(tester.view.reset);
            addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);

            final adapter = FixtureAdapter(fixture);
            final container = fixtureContainer(fixture, adapter, theme: theme);
            addTearDown(container.dispose);

            final problems = <String>[];
            var route = '/';
            final previous = FlutterError.onError;
            FlutterError.onError = (details) => problems.add('$route: ${_describe(details)}');
            try {
              await tester.pumpWidget(UncontrolledProviderScope(container: container, child: const CentuaryApp()));
              await _settle(tester);
              final router = container.read(routerProvider);
              for (route in _routes(fixture)) {
                router.go(route);
                await _settle(tester);
                problems
                  ..addAll(_clippedText(tester).map((p) => '$route: $p'))
                  ..addAll(_escapedSteppers(tester).map((p) => '$route: $p'));
              }
              if (!fixture.agent) {
                // The invoice sheet (GST breakdown) over the invoices list.
                route = '/c/account/invoices (sheet)';
                router.go('/c/account/invoices');
                await _settle(tester);
                final number = (fixture.body('GET /v1/me/invoices')['items']! as List<Object?>)
                    .cast<Map<String, Object?>>();
                await tester.tap(find.text(number.first['number']! as String).first);
                await _settle(tester);
                problems.addAll(_clippedText(tester).map((p) => '$route: $p'));
              }
              // Let toasts and transitions finish so no timer outlives the test.
              await tester.pump(const Duration(seconds: 3));
            } finally {
              FlutterError.onError = previous;
            }
            expect(problems.toSet().toList(), isEmpty, reason: 'unrecorded calls: ${adapter.missing}');
          });
        }
      }
    }
  }
}
