import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/api_failure.dart';
import '../../../core/api/generated/export.dart';
import '../../../core/api/idempotency.dart';
import '../../../core/domain/ordering.dart';
import '../../../data/cart_repository.dart';
import '../../shared/checkout_cards.dart';
import '../../shared/load_state.dart';

class CustomerCartScreen extends ConsumerStatefulWidget {
  const CustomerCartScreen({super.key});

  @override
  ConsumerState<CustomerCartScreen> createState() => _CustomerCartScreenState();
}

class _CustomerCartScreenState extends ConsumerState<CustomerCartScreen> {
  String? _key;
  bool _placing = false;

  Future<void> _setCheckout(Checkout next) async {
    try {
      await ref.read(cartProvider.notifier).setCheckout(next);
    } catch (error) {
      if (mounted) showCzToast(context, ApiFailure.from(error).message, tone: CzToastTone.err);
    }
  }

  Future<void> _place() async {
    setState(() => _placing = true);
    try {
      final placed = await ref.read(cartProvider.notifier).place(_key ??= newIdempotencyKey());
      _key = null;
      if (mounted) {
        final also = placed.also.map((order) => order.ref).join(', ');
        context.go(
          Uri(
            path: '/c/cart/placed',
            queryParameters: {'id': placed.id, 'ref': placed.ref, if (also.isNotEmpty) 'also': also},
          ).toString(),
        );
      }
    } catch (error) {
      if (mounted) showCzToast(context, ApiFailure.from(error).message, tone: CzToastTone.err);
    } finally {
      if (mounted) setState(() => _placing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final cart = ref.watch(cartProvider);
    final lines = cart.value?.lines ?? const <CartLine>[];
    final c = cart.value;
    final scheduled = c?.checkout.deliveryMode == DeliveryMode.scheduledDelivery;
    final missingDate = scheduled && (c?.checkout.deliveryDate ?? '').isEmpty;
    final totals = c == null ? null : cartTotals(c);
    return CzScreen(
      header: CzMobileHeader(
        title: 'Cart',
        sub: lines.isEmpty ? 'Empty' : '${lines.length} line item${lines.length > 1 ? 's' : ''}',
      ),
      onRefresh: () => ref.refresh(cartProvider.future),
      footer: lines.isEmpty
          ? null
          : CzStack(
              gap: 7,
              children: [
                if (missingDate)
                  const CzText(
                    'Choose a scheduled dispatch date to continue',
                    size: 11.5,
                    tone: CzTextTone.error,
                    align: TextAlign.center,
                  ),
                CzButton(
                  label: 'Place order — ${inr(totals!.total)}',
                  icon: CzIcons.send,
                  size: CzButtonSize.lg,
                  full: true,
                  onPressed: missingDate || _placing ? null : _place,
                ),
              ],
            ),
      children: [
        LoadState(
          value: cart,
          loading: const CzSkeletonDetail(items: 3),
          onRetry: () => ref.invalidate(cartProvider),
          builder: (cart) {
            if (cart.lines.isEmpty) {
              return CzEmptyState(
                icon: CzIcons.shoppingCart,
                title: 'Your cart is empty',
                body: 'Browse the catalog and add fabrics to order.',
                action: CzButton(
                  label: 'Browse products',
                  size: CzButtonSize.sm,
                  icon: CzIcons.package,
                  onPressed: () => context.go('/c/products'),
                ),
              );
            }
            final next = nextOffer(cart.offers, totals?.subtotal ?? 0);
            return CzStack(
              gap: 12,
              children: [
                if (cart.editing case final editing?)
                  CzCallout(
                    'You are editing ${editing.ref}. Placing the cart sends your changes under the same number.',
                    icon: CzIcons.pencil,
                    compact: true,
                  ),
                CartLines(lines: cart.lines, removeNote: ' from your cart'),
                if (next != null)
                  CzNotice(
                    'Add ${inr(next.min - (totals?.subtotal ?? 0))} more to unlock ${qtyText(next.pct)}% discount',
                    icon: CzIcons.badgePercent,
                  ),
                PaymentModeCard(
                  cart: cart,
                  customer: true,
                  onChanged: (mode) => _setCheckout(cart.checkout.copyWith(payMode: mode)),
                ),
                DeliveryCard(
                  checkout: cart.checkout,
                  onChanged: _setCheckout,
                  lockNote: "Today's prices are locked in for this booking, even if rates rise before dispatch.",
                  remarksLabel: 'Remarks for Centuary (optional)',
                  remarksHint: 'e.g. Pack in 2 rolls, deliver after 10am',
                  placeHint: 'Leave blank to deliver to your registered address',
                ),
                SummaryCard(totals: cartTotals(cart)),
                const CzIconNote(
                  'No payment is collected in the app. Pay by bank transfer, UPI or cheque against the invoice.',
                  icon: CzIcons.info,
                ),
              ],
            );
          },
        ),
      ],
    );
  }
}
