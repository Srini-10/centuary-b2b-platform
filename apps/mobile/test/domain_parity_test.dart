import 'dart:convert';
import 'dart:io';

import 'package:centuary/core/domain/order_flow.dart';
import 'package:centuary/core/domain/pricing.dart';
import 'package:cz_ui/cz_ui.dart';
import 'package:flutter_test/flutter_test.dart';

// Fixtures are produced by running the prototype's own code (packages/domain: pnpm gen).
final golden =
    jsonDecode(File('../../packages/domain/fixtures/golden.json').readAsStringSync()) as Map<String, Object?>;

List<Object?> _list(Object? value) => value! as List<Object?>;

Map<String, Object?> _map(Object? value) => value! as Map<String, Object?>;

void main() {
  final gstRates = {for (final p in _list(golden['products']).map(_map)) p['id']! as String: p['gstRate']! as num};
  final offers = [
    for (final o in _list(golden['offers']).map(_map))
      (id: o['id']! as String, minAmount: o['minAmount']! as num, pct: o['pct']! as num, active: o['active']! as bool),
  ];

  test('cart totals, proforma offers and proforma totals for every seeded order', () {
    for (final cart in _list(golden['carts']).map(_map)) {
      final lines = [
        for (final item in _list(cart['items']).map(_map))
          (
            productId: item['productId']! as String,
            qty: item['qty']! as num,
            price: item['price']! as num,
            lineStatus: item['lineStatus'] as String?,
          ),
      ];
      final totals = calcTotals(lines, gstRates);
      expect(totals.toJson(), cart['totals']);
      expect(proformaOfferFor(offers, totals.subtotal)?.id, cart['offerId']);
      for (final entry in _list(cart['proforma']).map(_map)) {
        expect(withProforma(totals, entry['pct']! as num).toJson(), entry['totals']);
      }
    }
  });

  test('documented cart: P1 500 m + P13 600 m', () {
    final lines = [
      (productId: 'P1', qty: 500, price: 118, lineStatus: null),
      (productId: 'P13', qty: 600, price: 198, lineStatus: null),
    ];
    final totals = calcTotals(lines, gstRates);
    expect(inr(totals.total), '₹1,89,156.00');
    final offer = proformaOfferFor(offers, totals.subtotal)!;
    expect(offer.id, 'PO1');
    expect(inr(withProforma(totals, offer.pct).total), '₹1,79,699.00');
  });

  test('cut metres', () {
    for (final row in _list(golden['metres']).map(_list)) {
      expect(metresFor(row[0] as num?, row[1] as num?), row[2]);
    }
  });

  test('money formatting', () {
    final format = _map(golden['format']);
    final money = {'INRc': inrCompact, 'lakh': lakh};
    for (final MapEntry(key: name, value: fn) in money.entries) {
      for (final row in _list(format[name]).map(_list)) {
        if (name == 'INRc' && (row[0]! as num) < 100000) continue;
        expect(fn(row[0]! as num), row[1], reason: '$name(${row[0]})');
      }
    }
    expect(inr(0), '₹0.00');
    expect(inr(100.99), '₹100.99');
  });

  test('dates, times and greetings in IST', () {
    final format = _map(golden['format']);
    final dates = {
      'fmtDate': fmtDate,
      'fmtDT': fmtDT,
      'fmtShortDate': fmtShortDate,
      'istDate': istDate,
      'todayLine': todayLine,
      'greeting': greeting,
    };
    for (final MapEntry(key: name, value: fn) in dates.entries) {
      for (final row in _list(format[name]).map(_list)) {
        expect(fn(DateTime.parse(row[0]! as String)), row[1], reason: '$name(${row[0]})');
      }
    }
  });

  test('order, payment, sample and pricelist flows', () {
    expect({
      'order': orderFlow,
      'proforma': proformaFlow,
      'branches': orderBranches,
      'pay': payStatuses,
      'sample': sampleStatuses,
      'pricelist': pricelistStatuses,
    }, golden['flows']);
  });

  test('seller letterhead', () {
    expect([const CzSellerBox().name, const CzSellerBox().addr, const CzSellerBox().gstin], [CzSeller.name, CzSeller.addr, CzSeller.gstin]);
    final seller = _map(golden['seller']);
    expect({
      'name': CzSeller.name,
      'office': CzSeller.office,
      'addr': CzSeller.addr,
      'gstin': CzSeller.gstin,
      'phone': CzSeller.phone,
      'mobile': CzSeller.mobile,
      'offMobile': CzSeller.offMobile,
      'email': CzSeller.email,
      'jurisdiction': CzSeller.jurisdiction,
    }, seller);
  });
}
