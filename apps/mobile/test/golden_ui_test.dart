import 'package:centuary/app.dart';
import 'package:centuary/core/api/generated/export.dart';
import 'package:centuary/core/router/router.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:golden_toolkit/golden_toolkit.dart';

import 'support/fixture_app.dart' as fixtures;

const _testDevices = [
  Device(name: 'phone', size: Size(360, 800)),
  Device(name: 'tablet', size: Size(768, 1024)),
];

Future<void> _settle(WidgetTester tester) async {
  for (var i = 0; i < 12; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

void main() {
  setUpAll(() async {
    await fixtures.loadAppFonts();
  });

  group('Centuary Golden Tests', () {
    testGoldens('Login screen - Customer role', (tester) async {
      final container = fixtures.loggedOutContainer(
        role: AppRole.customer,
        clock: () => DateTime(2026, 10, 22),
      );
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const CentuaryApp(),
        ),
      );
      await _settle(tester);

      await multiScreenGolden(
        tester,
        'login_screen_customer',
        devices: _testDevices,
        customPump: _settle,
      );
    });

    testGoldens('Login screen - Agent role', (tester) async {
      final container = fixtures.loggedOutContainer(
        role: AppRole.agent,
        clock: () => DateTime(2026, 10, 22),
      );
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const CentuaryApp(),
        ),
      );
      await _settle(tester);

      await multiScreenGolden(
        tester,
        'login_screen_agent',
        devices: _testDevices,
        customPump: _settle,
      );
    });

    testGoldens('Customer Home Screen', (tester) async {
      final fixture = fixtures.Fixture.load('customer');
      final adapter = fixtures.FixtureAdapter(fixture);
      final container = fixtures.fixtureContainer(fixture, adapter);
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const CentuaryApp(),
        ),
      );
      await _settle(tester);

      final router = container.read(routerProvider);
      router.go('/c/home');
      await _settle(tester);

      await multiScreenGolden(
        tester,
        'customer_home_screen',
        devices: _testDevices,
        customPump: _settle,
      );
    });

    testGoldens('Customer Catalog Screen', (tester) async {
      final fixture = fixtures.Fixture.load('customer');
      final adapter = fixtures.FixtureAdapter(fixture);
      final container = fixtures.fixtureContainer(fixture, adapter);
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const CentuaryApp(),
        ),
      );
      await _settle(tester);

      final router = container.read(routerProvider);
      router.go('/c/products');
      await _settle(tester);

      await multiScreenGolden(
        tester,
        'customer_products_screen',
        devices: _testDevices,
        customPump: _settle,
      );
    });

    testGoldens('Customer Cart Screen (Filled)', (tester) async {
      final fixture = fixtures.Fixture.load('customer').withFilledCart();
      final adapter = fixtures.FixtureAdapter(fixture);
      final container = fixtures.fixtureContainer(fixture, adapter);
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const CentuaryApp(),
        ),
      );
      await _settle(tester);

      final router = container.read(routerProvider);
      router.go('/c/cart');
      await _settle(tester);

      await multiScreenGolden(
        tester,
        'customer_cart_screen',
        devices: _testDevices,
        customPump: _settle,
      );
    });

    testGoldens('Customer Orders Screen', (tester) async {
      final fixture = fixtures.Fixture.load('customer');
      final adapter = fixtures.FixtureAdapter(fixture);
      final container = fixtures.fixtureContainer(fixture, adapter);
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const CentuaryApp(),
        ),
      );
      await _settle(tester);

      final router = container.read(routerProvider);
      router.go('/c/orders');
      await _settle(tester);

      await multiScreenGolden(
        tester,
        'customer_orders_screen',
        devices: _testDevices,
        customPump: _settle,
      );
    });

    testGoldens('Customer Account Screen', (tester) async {
      final fixture = fixtures.Fixture.load('customer');
      final adapter = fixtures.FixtureAdapter(fixture);
      final container = fixtures.fixtureContainer(fixture, adapter);
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const CentuaryApp(),
        ),
      );
      await _settle(tester);

      final router = container.read(routerProvider);
      router.go('/c/account');
      await _settle(tester);

      await multiScreenGolden(
        tester,
        'customer_account_screen',
        devices: _testDevices,
        customPump: _settle,
      );
    });

    testGoldens('Agent Home Screen', (tester) async {
      final fixture = fixtures.Fixture.load('agent');
      final adapter = fixtures.FixtureAdapter(fixture);
      final container = fixtures.fixtureContainer(fixture, adapter);
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const CentuaryApp(),
        ),
      );
      await _settle(tester);

      final router = container.read(routerProvider);
      router.go('/a/home');
      await _settle(tester);

      await multiScreenGolden(
        tester,
        'agent_home_screen',
        devices: _testDevices,
        customPump: _settle,
      );
    });

    testGoldens('Agent Orders Screen', (tester) async {
      final fixture = fixtures.Fixture.load('agent');
      final adapter = fixtures.FixtureAdapter(fixture);
      final container = fixtures.fixtureContainer(fixture, adapter);
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const CentuaryApp(),
        ),
      );
      await _settle(tester);

      final router = container.read(routerProvider);
      router.go('/a/orders');
      await _settle(tester);

      await multiScreenGolden(
        tester,
        'agent_orders_screen',
        devices: _testDevices,
        customPump: _settle,
      );
    });
  });
}
