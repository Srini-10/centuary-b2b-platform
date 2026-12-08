import 'package:centuary/core/api/generated/export.dart';
import 'package:centuary/core/domain/ordering.dart';
import 'package:flutter_test/flutter_test.dart';

// These mirror packages/domain's variantText and widthOptions: the API and the app must write them the same way.
void main() {
  test('a width is written as a plain number, so the filter chips match the API list', () {
    expect(widthLabel(2.0), '2');
    expect(widthLabel(2), '2');
    expect(widthLabel(2.4), '2.4');
    expect(widthLabel(3.1), '3.1');
  });

  test('colour, size and GSM show only for the parts an order line has', () {
    expect(variantText(), '');
    expect(variantText(color: null, size: null, gsm: null), '');
    expect(variantText(color: 'White', size: '44"', gsm: 95), 'White · 44" · 95 GSM');
    expect(variantText(size: '58"'), '58"');
    expect(variantText(color: '', gsm: 120), '120 GSM');
  });

  test('cartTotals evaluates dynamic company offers and matches API orderValue totals', () {
    const offers = [
      ProformaOffer(id: 'o1', label: 'Volume 3%', minAmount: 60000, pct: 3, type: OfferType.volume),
      ProformaOffer(id: 'o2', label: 'Proforma 2%', minAmount: 50000, pct: 2, type: OfferType.proforma),
    ];
    const line = CartLine(
      id: 'l1',
      productId: 'p1',
      name: 'Poplin',
      shortNo: 'POP',
      unit: Unit.meters,
      price: 100,
      gstRate: 5,
      color: null,
      size: null,
      gsm: null,
      qty: 550,
      tan: null,
      cutPiece: null,
      cutLen: null,
      imageUrl: null,
    );
    final normalCart = Cart(
      lines: const [line],
      checkout: const Checkout(
        customerId: null,
        payMode: PayMode.normal,
        deliveryMode: DeliveryMode.readyDelivery,
        deliveryDate: null,
        transport: '',
        deliveryPlace: '',
        remarks: '',
      ),
      offers: offers,
      editing: null,
    );
    final normalTotals = cartTotals(normalCart);
    expect(normalTotals.subtotal, 55000);
    expect(normalTotals.discountPct, 0);
    expect(normalTotals.discount, 0);
    expect(normalTotals.proformaPct, 0);
    expect(normalTotals.total, 55000);
    expect(nextOffer(offers, normalTotals.subtotal)?.min, 60000);

    final proformaCart = normalCart.copyWith(
      lines: [line.copyWith(qty: 700)],
      checkout: normalCart.checkout.copyWith(payMode: PayMode.proforma),
    );
    final proformaTotals = cartTotals(proformaCart);
    expect(proformaTotals.subtotal, 70000);
    expect(proformaTotals.discountPct, 3);
    expect(proformaTotals.proformaPct, 2);
    expect(proformaTotals.discount, 0);
    expect(proformaTotals.proformaDiscount, 0);
    expect(proformaTotals.total, 70000);
    expect(cartOffer(proformaCart)?.id, 'o2');
  });

  test('packing completion treats >= 80% as Fully Packed and >0% to <80% as Partially packed', () {
    expect(isFullyPackedMetres(300, 239.99), isFalse);
    expect(isPartiallyPackedMetres(300, 239.99), isTrue);
    expect(isFullyPackedMetres(300, 240), isTrue);
    expect(isPartiallyPackedMetres(300, 240), isFalse);
    expect(isFullyPackedMetres(300, 250), isTrue);
    expect(isPartiallyPackedMetres(300, 250), isFalse);
    expect(isFullyPackedMetres(300, 299.99), isTrue);
    expect(isFullyPackedMetres(300, 300), isTrue);
    expect(isPartiallyPackedMetres(300, 300), isFalse);
    expect(isPartiallyPackedMetres(300, 0), isFalse);
    expect(packingPct(100, 79.99), 79);
    expect(packingPct(100, 80), 80);
    expect(packingProgressLabel(100, 0), 'Not Packed');
    expect(packingProgressLabel(100, 79.99), '79% Packed');
    expect(packingProgressLabel(100, 80), 'Fully Packed');
    expect(packingProgressLabel(100, 99.99), 'Fully Packed');
    expect(packingProgressLabel(100, 100), 'Fully Packed');
    expect(packingProgressLabel(100, 100), 'Fully Packed');
  });
}
