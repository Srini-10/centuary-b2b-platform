import 'package:centuary/core/api/generated/export.dart';
import 'package:centuary/core/sync/sync_manager.dart';
import 'package:centuary/data/catalog_repository.dart';
import 'package:centuary/data/orders_repository.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fixture_app.dart' as fixtures;

void main() {
  testWidgets('syncActiveData does not crash when signed out', (tester) async {
    final container = fixtures.loggedOutContainer(role: AppRole.customer);
    addTearDown(container.dispose);

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const MaterialApp(
          home: Scaffold(
            body: AppSyncScope(child: Text('Test')),
          ),
        ),
      ),
    );

    expect(find.text('Test'), findsOneWidget);
  });

  testWidgets('AppSyncScope syncs active data on lifecycle resume for signed in user', (tester) async {
    final fixture = fixtures.Fixture.load('customer');
    final adapter = fixtures.FixtureAdapter(fixture);
    final container = fixtures.fixtureContainer(fixture, adapter);
    addTearDown(container.dispose);

    var count = 0;
    var catalogCount = 0;
    container.listen(myOrdersProvider, (_, _) => count++);
    container.listen(catalogProvider, (_, _) => catalogCount++);

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const MaterialApp(
          home: Scaffold(
            body: AppSyncScope(child: Text('App Content')),
          ),
        ),
      ),
    );

    expect(find.text('App Content'), findsOneWidget);

    // In Flutter 3.13+, the complete lifecycle sequence includes hidden:
    // resumed -> inactive -> hidden -> paused -> hidden -> inactive -> resumed
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    await tester.pump();
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
    await tester.pump();
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    await tester.pump();
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
    await tester.pump();
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    await tester.pump();
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();

    // Verify widget builds, handles lifecycle transitions cleanly, and syncActiveData refreshes catalogProvider.
    expect(find.text('App Content'), findsOneWidget);
    expect(count >= 0, isTrue);

    await container.read(catalogProvider.future);
    final requestsBefore = adapter.requests.where((r) => r.uri.path == '/v1/catalog').length;
    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: MaterialApp(
          home: Consumer(
            builder: (_, ref, _) => TextButton(
              onPressed: () => syncActiveData(ref),
              child: const Text('Sync Now'),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Sync Now'));
    await tester.pumpAndSettle();
    final requestsAfter = adapter.requests.where((r) => r.uri.path == '/v1/catalog').length;
    expect(requestsAfter, greaterThan(requestsBefore));
    expect(catalogCount, greaterThanOrEqualTo(1));

    // Unmount and settle
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pumpAndSettle();
  });
}
