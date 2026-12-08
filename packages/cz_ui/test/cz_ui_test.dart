import 'dart:io';

import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

Future<void> _loadInter() async {
  final bytes = File('assets/fonts/InterVariable.ttf').readAsBytesSync();
  await (FontLoader(czFontFamily)..addFont(Future.value(ByteData.sublistView(bytes)))).load();
}

Widget _app(Widget child, {double width = 360, double scale = 1}) => MaterialApp(
  theme: CzTheme.data(CzTokens.of(CzThemeKey.professional, dark: false)),
  home: MediaQuery(
    data: MediaQueryData(size: Size(width, 800), textScaler: TextScaler.linear(scale)),
    child: Scaffold(
      body: Align(
        alignment: Alignment.topLeft,
        child: SizedBox(width: width, child: child),
      ),
    ),
  ),
);

void main() {
  setUpAll(_loadInter);

  group('qtyLabel', () {
    test('rounds summed decimals to 2 places and drops trailing zeros', () {
      expect(qtyLabel(100.1 + 200.2), '300.3');
      expect(qtyLabel(2.0), '2');
      expect(qtyLabel(2.4), '2.4');
      expect(qtyLabel(0.125), '0.13');
      expect(qtyLabel(500), '500');
      expect(qtyLabel(null), '0');
      expect(roundQty(100.1 + 200.2), 300.3);
      expect(roundQty(250.20000000000005), 250.2);
      expect(roundQty(300.0), isA<int>());
    });
  });

  group('CzTotalsBlock', () {
    Widget totals({num cgst = 0, num sgst = 0, num igst = 0}) => CzTotalsBlock(
      subtotal: 100000,
      discountPct: 0,
      discount: 0,
      taxable: 100000,
      cgst: cgst,
      sgst: sgst,
      igst: igst,
      total: 100000 + cgst + sgst + igst,
    );

    testWidgets('an inter-state invoice shows IGST instead of zero CGST and SGST', (tester) async {
      await tester.pumpWidget(_app(totals(igst: 5000)));
      expect(find.text('IGST'), findsOneWidget);
      expect(find.text('₹5,000.00'), findsOneWidget);
      expect(find.text('CGST'), findsNothing);
      expect(find.text('SGST'), findsNothing);
    });

    testWidgets('an intra-state invoice keeps CGST and SGST', (tester) async {
      await tester.pumpWidget(_app(totals(cgst: 2500, sgst: 2500)));
      expect(find.text('CGST'), findsOneWidget);
      expect(find.text('SGST'), findsOneWidget);
      expect(find.text('IGST'), findsNothing);
    });
  });

  group('CzProductCard', () {
    for (final (width, scale) in [(320.0, 1.0), (320.0, 1.3), (360.0, 1.0), (360.0, 1.3), (412.0, 1.0)]) {
      testWidgets('the in-cart stepper stays inside the card and + works at ${width.toInt()} dp ×$scale', (
        tester,
      ) async {
        num? stepped;
        // A two-column catalogue tile: 18 dp page padding and a 10 dp gap.
        final tile = (width - 36 - 10) / 2;
        await tester.pumpWidget(
          _app(
            Padding(
              padding: const EdgeInsets.only(left: 18),
              child: SizedBox(
                width: tile,
                child: IntrinsicHeight(
                  child: CzProductCard(
                    name: 'Premium Cotton Poplin 40s',
                    size: 'Wth 2.4',
                    unit: 'Meters',
                    price: '₹1,250',
                    priceNote: '/metre · +5% GST',
                    onOpen: () {},
                    action: CzStepper(compact: true, qty: 100.1 + 200.2, onChanged: (next) => stepped = next),
                  ),
                ),
              ),
            ),
            width: width,
            scale: scale,
          ),
        );
        expect(tester.takeException(), isNull);
        expect(find.text('300.3'), findsOneWidget);
        final card = tester.getRect(find.byType(CzCard));
        final stepper = tester.getRect(find.byType(CzStepper));
        expect(stepper.left, greaterThanOrEqualTo(card.left));
        expect(stepper.right, lessThanOrEqualTo(card.right));
        await tester.tap(find.bySemanticsLabel('Increase'));
        expect(stepped, isNotNull);
      });
    }
  });

  testWidgets('a product photo that fails to load falls back to the placeholder', (tester) async {
    await tester.pumpWidget(_app(const CzProductImage(height: 86, url: 'https://example.invalid/photo.jpg')));
    expect(find.text('fabric photo'), findsOneWidget);
    await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 200)));
    await tester.pump();
    expect(find.text('fabric photo'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('key/value rows wrap a long label instead of pushing the value off the card', (tester) async {
    await tester.pumpWidget(
      _app(
        const CzKeyValueRow(label: 'Proforma advance discount (5%)', value: '− ₹1,05,000', saving: true),
        width: 290,
        scale: 1.3,
      ),
    );
    expect(tester.takeException(), isNull);
    final value = tester.getRect(find.text('− ₹1,05,000'));
    expect(value.right, lessThanOrEqualTo(290));
  });

  testWidgets('a KPI figure scales to fit its column instead of being clipped', (tester) async {
    await tester.pumpWidget(
      _app(const CzKpiCard(icon: CzIcons.wallet, label: 'Outstanding due', value: '₹2,45,680'), width: 157, scale: 1.3),
    );
    expect(tester.takeException(), isNull);
    final card = tester.getRect(find.byType(CzKpiCard));
    final figure = tester.getRect(find.byType(FittedBox));
    expect(figure.right, lessThanOrEqualTo(card.right));
  });

  group('CzQtyPanel', () {
    const product = CzQtyProduct(
      name: 'Premium Poplin',
      price: 120,
      kilograms: false,
      shortNo: 'POP-01',
      unitLabel: 'm',
    );

    testWidgets('cut value is shared and synchronized between Total metres and Tan × cut piece tabs', (tester) async {
      CzQtyValue? confirmed;
      await tester.pumpWidget(
        _app(
          CzQtyPanel(
            product: product,
            onConfirm: (val) => confirmed = val,
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Initially in Total Metres tab
      expect(find.text('Total metres'), findsOneWidget);
      expect(find.text('Tan × cut piece'), findsOneWidget);

      // Enter 25 in Cut (m)
      final cutField = find.widgetWithText(CzField, 'Cut (m)');
      expect(cutField, findsOneWidget);
      final cutInput = find.descendant(of: cutField, matching: find.byType(TextField));
      await tester.enterText(cutInput, '25');
      await tester.pumpAndSettle();

      // Switch to Tan × cut piece tab
      await tester.tap(find.text('Tan × cut piece'));
      await tester.pumpAndSettle();

      // Cut piece (m) should reflect 25 and derived total should be 4 × 25 = 100 m
      final cutPieceField = find.byWidgetPredicate((w) => w is CzField && w.label == 'Cut piece (m)');
      expect(cutPieceField, findsOneWidget);
      expect(find.descendant(of: cutPieceField, matching: find.text('25')), findsOneWidget);
      expect(find.text('100 m'), findsOneWidget);

      // Update Cut piece (m) to 35
      final cutPieceInput = find.descendant(of: cutPieceField, matching: find.byType(TextField));
      await tester.enterText(cutPieceInput, '35');
      await tester.pumpAndSettle();

      // Derived total should now be 4 × 35 = 140 m
      expect(find.text('140 m'), findsOneWidget);

      // Switch back to Total metres tab
      await tester.tap(find.text('Total metres'));
      await tester.pumpAndSettle();

      // Cut (m) in Total metres should now show 35
      final cutFieldAgain = find.widgetWithText(CzField, 'Cut (m)');
      expect(find.descendant(of: cutFieldAgain, matching: find.text('35')), findsOneWidget);

      // Confirm and verify value
      await tester.tap(find.text('Add to cart'));
      await tester.pumpAndSettle();
      expect(confirmed, isNotNull);
      expect(confirmed!.byTan, isFalse);
      expect(confirmed!.qty, 500);
      expect(confirmed!.cutLen, 35);
    });
  });
}
