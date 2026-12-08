import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/api_failure.dart';
import '../../core/api/generated/export.dart';
import '../../core/domain/ordering.dart';
import '../../data/cart_repository.dart';

// The customer's product card. ADD opens the product; once in the cart the stepper shows the fabric's total and steps its latest line.
class CustomerProductCard extends ConsumerWidget {
  const CustomerProductCard({super.key, required this.product, required this.onOpen});

  final CatalogProduct product;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final p = product;
    final cart = ref.watch(cartProvider).value;
    final lines = [
      for (final line in cart?.lines ?? const <CartLine>[])
        if (line.productId == p.id) line,
    ];
    final qty = roundQty(lines.fold<num>(0, (sum, line) => sum + line.qty));
    final saving = cart == null ? 0 : (bestDiscountOffer(cart.offers, 600 * p.price)?.pct ?? 0);
    return CzProductCard(
      name: p.name,
      size: 'Wth ${qtyText(p.wth)}',
      unit: p.unit.json ?? 'Unknown',
      price: inr(p.price),
      priceNote: '/${unitName(p.unit)} · +${qtyText(p.gstRate)}% GST',
      imageUrl: p.imageUrl,
      ribbon: saving > 0 ? 'SAVE ${qtyText(saving)}% ON VOLUME' : null,
      onOpen: onOpen,
      action: qty == 0
          ? CzAddButton(onPressed: onOpen)
          : CzStepper(
              compact: true,
              qty: qty,
              onChanged: (next) async {
                final last = lines.last;
                final lastQty = roundQty(last.qty + next - qty);
                try {
                  await ref.read(cartProvider.notifier).step(last, lastQty <= 0 ? 0 : lastQty);
                  if (next <= 0 && context.mounted) showCzToast(context, 'Removed from cart');
                } catch (error) {
                  if (context.mounted) showCzToast(context, ApiFailure.from(error).message, tone: CzToastTone.err);
                }
              },
            ),
    );
  }
}
