import 'package:centuary/core/api/generated/export.dart';
import 'package:centuary/data/requests_repository.dart';
import 'package:centuary/features/shared/pricelist_request_detail_screen.dart';
import 'package:centuary/features/shared/requests_panel.dart';
import 'package:centuary/features/shared/sample_request_detail_screen.dart';
import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  final sample1 = SampleRequest(
    id: 's-1',
    ref: 'SMP-1001',
    createdAt: DateTime.parse('2026-08-10T10:00:00Z'),
    forSelf: false,
    customerId: 'cust-1',
    business: 'Lakshmi Fabrics',
    agentId: 'ag-1',
    agentName: 'Ramesh Kumar',
    notes: 'Please send urgent swatches.',
    raisedBy: 'Lakshmi Fabrics',
    products: const [
      SampleProduct(id: 'p-1', name: 'Oxford Shirting'),
      SampleProduct(id: 'p-2', name: 'Rayon Challis 140 GSM'),
    ],
    colour: 'Navy Blue & Sky Blue',
    status: SampleStatus.approved,
    contact: 'Lakshmi Narayanan',
    mobile: '+91 98765 43210',
    city: 'Surat',
    address: 'Ring Road Textile Market, Surat',
  );

  final pricelist1 = PricelistRequest(
    id: 'p-1',
    ref: 'PL-2001',
    createdAt: DateTime.parse('2026-08-11T11:00:00Z'),
    forSelf: true,
    customerId: null,
    business: null,
    agentId: 'ag-1',
    agentName: 'Ramesh Kumar',
    notes: 'Updated wholesale rates for South zone.',
    raisedBy: 'Ramesh Kumar',
    categories: const [
      PricelistCategory(id: 'c-1', name: 'Cotton Shirting'),
      PricelistCategory(id: 'c-2', name: 'Linen'),
    ],
    status: PricelistStatus.sent,
    sentAt: DateTime.parse('2026-08-12T09:00:00Z'),
    contact: 'Ramesh Kumar',
    mobile: '+91 91234 56789',
    city: 'Coimbatore',
    address: 'Mill Road, Coimbatore',
  );

  Widget wrap(Widget child, {List<dynamic> overrides = const []}) {
    return ProviderScope(
      overrides: overrides.cast(),
      child: MaterialApp(
        theme: CzTheme.data(CzTokens.of(CzThemeKey.professional, dark: false)),
        home: Scaffold(body: child),
      ),
    );
  }

  testWidgets('RequestsPanel switches between Sample and Pricelist tabs', (tester) async {
    final myRequests = MyRequests(
      samples: [sample1],
      pricelists: [pricelist1],
    );

    await tester.pumpWidget(
      wrap(
        const RequestsPanel(agent: false),
        overrides: [
          myRequestsProvider.overrideWith((ref) => myRequests),
        ],
      ),
    );
    await tester.pumpAndSettle();

    // Defaults to Sample requests tab
    expect(find.text('Sample requests'), findsOneWidget);
    expect(find.text('Pricelist requests'), findsOneWidget);
    expect(find.text('Request a sample'), findsOneWidget);
    expect(find.text('Request pricelist'), findsNothing);
    expect(find.text('Oxford Shirting +1 more'), findsOneWidget);

    // Switch to Pricelist requests tab
    await tester.tap(find.text('Pricelist requests'));
    await tester.pumpAndSettle();

    // Shows Pricelist content
    expect(find.text('Request pricelist'), findsOneWidget);
    expect(find.text('Request a sample'), findsNothing);
    expect(find.text('Cotton Shirting, Linen'), findsOneWidget);

    // Switch back to Sample requests tab
    await tester.tap(find.text('Sample requests'));
    await tester.pumpAndSettle();
    expect(find.text('Request a sample'), findsOneWidget);
    expect(find.text('Oxford Shirting +1 more'), findsOneWidget);
  });

  testWidgets('SampleRequestDetailScreen displays all sample details correctly', (tester) async {
    await tester.pumpWidget(
      wrap(
        SampleRequestDetailScreen(
          id: sample1.id,
          initial: sample1,
          backPath: '/c/account/samples',
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('SMP-1001'), findsWidgets);
    expect(find.text('Approved'), findsWidgets);
    expect(find.text('Oxford Shirting'), findsOneWidget);
    expect(find.text('Rayon Challis 140 GSM'), findsOneWidget);
    expect(find.text('Navy Blue & Sky Blue'), findsOneWidget);
    expect(find.text('Lakshmi Narayanan'), findsOneWidget);
    expect(find.text('+91 98765 43210'), findsOneWidget);
    expect(find.text('Surat'), findsOneWidget);
    expect(find.text('Please send urgent swatches.'), findsOneWidget);
  });

  testWidgets('PricelistRequestDetailScreen displays pricelist details and PDF share action', (tester) async {
    await tester.pumpWidget(
      wrap(
        PricelistRequestDetailScreen(
          id: pricelist1.id,
          initial: pricelist1,
          backPath: '/c/account/samples',
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('PL-2001'), findsWidgets);
    expect(find.text('Sent'), findsWidgets);
    expect(find.text('View / Share rate card (PDF)'), findsOneWidget);
    expect(find.text('Cotton Shirting'), findsOneWidget);
    expect(find.text('Linen'), findsOneWidget);
    expect(find.text('Ramesh Kumar'), findsWidgets);
    expect(find.text('Updated wholesale rates for South zone.'), findsOneWidget);
  });

  testWidgets('Tapping sample and pricelist rows navigates to their respective detail screens', (tester) async {
    final myRequests = MyRequests(
      samples: [sample1],
      pricelists: [pricelist1],
    );

    final router = GoRouter(
      initialLocation: '/c/account/samples',
      routes: [
        GoRoute(
          path: '/c/account/samples',
          builder: (_, _) => const Scaffold(body: RequestsPanel(agent: false)),
          routes: [
            GoRoute(
              path: ':id',
              builder: (_, state) => SampleRequestDetailScreen(
                id: state.pathParameters['id']!,
                initial: state.extra as SampleRequest?,
                backPath: '/c/account/samples',
              ),
            ),
          ],
        ),
        GoRoute(
          path: '/c/account/pricelists/:id',
          builder: (_, state) => PricelistRequestDetailScreen(
            id: state.pathParameters['id']!,
            initial: state.extra as PricelistRequest?,
            backPath: '/c/account/samples',
          ),
        ),
      ],
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          myRequestsProvider.overrideWith((ref) => myRequests),
        ],
        child: MaterialApp.router(
          theme: CzTheme.data(CzTokens.of(CzThemeKey.professional, dark: false)),
          routerConfig: router,
        ),
      ),
    );
    await tester.pumpAndSettle();

    // Tap on sample request row
    await tester.tap(find.text('Oxford Shirting +1 more'));
    await tester.pumpAndSettle();

    // Verify detail screen is shown
    expect(find.text('Requested fabrics'), findsOneWidget);
    expect(find.text('Navy Blue & Sky Blue'), findsOneWidget);

    // Go back
    router.go('/c/account/samples');
    await tester.pumpAndSettle();

    // Switch to Pricelist tab
    await tester.tap(find.text('Pricelist requests'));
    await tester.pumpAndSettle();

    // Tap on pricelist request row
    await tester.tap(find.text('Cotton Shirting, Linen'));
    await tester.pumpAndSettle();

    // Verify pricelist detail screen is shown
    expect(find.text('Requested categories'), findsOneWidget);
    expect(find.text('View / Share rate card (PDF)'), findsOneWidget);
  });
}
