import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/api_failure.dart';
import '../../../core/api/generated/export.dart';
import '../../../core/api/idempotency.dart';
import '../../../core/domain/ordering.dart';
import '../../../data/account_repository.dart';
import '../../../data/cart_repository.dart';
import '../../shared/checkout_cards.dart';
import '../../shared/load_state.dart';

// The agent picks the customer here, then sends the cart as an order request.
class AgentCartScreen extends ConsumerStatefulWidget {
  const AgentCartScreen({super.key});

  @override
  ConsumerState<AgentCartScreen> createState() => _AgentCartScreenState();
}

class _AgentCartScreenState extends ConsumerState<AgentCartScreen> {
  String? _key;
  bool _sending = false;

  Future<void> _setCheckout(Checkout next) async {
    try {
      await ref.read(cartProvider.notifier).setCheckout(next);
    } catch (error) {
      if (mounted) showCzToast(context, ApiFailure.from(error).message, tone: CzToastTone.err);
    }
  }

  Future<void> _send(AgentCustomer customer, num total) async {
    final confirmed = await showCzConfirm(
      context,
      title: 'Send this order request?',
      body: 'Request for ${customer.business} — ${inr(total)} — goes to Centuary admin for approval.',
      confirmLabel: 'Send request',
    );
    if (!confirmed) return;
    setState(() => _sending = true);
    try {
      final placed = await ref.read(cartProvider.notifier).place(_key ??= newIdempotencyKey());
      _key = null;
      if (!mounted) return;
      showCzToast(context, 'Request sent for ${placed.business}');
      context.go(
        Uri(
          path: '/a/cart/sent',
          queryParameters: {'request': placed.requestNo, 'business': placed.business},
        ).toString(),
      );
    } catch (error) {
      if (mounted) showCzToast(context, ApiFailure.from(error).message, tone: CzToastTone.err);
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final cart = ref.watch(cartProvider);
    final customers = ref.watch(myCustomersProvider).value?.items ?? const <AgentCustomer>[];
    final c = cart.value;
    final lines = c?.lines ?? const <CartLine>[];
    final customer = customers.where((x) => x.id == c?.checkout.customerId).firstOrNull;
    final scheduled = c?.checkout.deliveryMode == DeliveryMode.scheduledDelivery;
    final missingDate = scheduled && (c?.checkout.deliveryDate ?? '').isEmpty;
    final total = c == null ? 0 : cartTotals(c).total;
    return CzScreen(
      header: CzMobileHeader(
        title: 'Cart',
        sub: lines.isEmpty ? 'Empty' : '${lines.length} line item${lines.length > 1 ? 's' : ''}',
      ),
      onRefresh: () => Future.wait([ref.refresh(cartProvider.future), ref.refresh(myCustomersProvider.future)]),
      footer: lines.isEmpty
          ? null
          : CzStack(
              gap: 7,
              children: [
                // The prototype disabled Send without saying why when the date was missing.
                if (customer != null && missingDate)
                  const CzText(
                    'Choose a scheduled dispatch date to continue',
                    size: 11.5,
                    tone: CzTextTone.error,
                    align: TextAlign.center,
                  ),
                CzButton(
                  label: customer == null ? 'Select a customer to continue' : 'Send order request — ${inr(total)}',
                  icon: CzIcons.send,
                  size: CzButtonSize.lg,
                  full: true,
                  // Held while the cart reloads (a company switch), so the total confirmed is the one sent.
                  onPressed: customer == null || missingDate || _sending || cart.isLoading
                      ? null
                      : () => _send(customer, total),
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
                title: 'Cart is empty',
                body: 'Add fabrics from Products to raise an order for a customer.',
                action: CzButton(
                  label: 'Browse products',
                  size: CzButtonSize.sm,
                  icon: CzIcons.package,
                  onPressed: () => context.go('/a/products'),
                ),
              );
            }
            return CzStack(
              gap: 12,
              children: [
                CzCard(
                  accent: customer == null,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const CzSectionTitle('Ordering for'),
                      CzField(
                        label: 'Select customer',
                        required: true,
                        error: customer == null ? 'Choose which customer this order is for' : null,
                        child: CzSelect<String>(
                          value: customer?.id,
                          placeholder: 'Choose customer',
                          options: [
                            for (final x in customers)
                              if (x.status == RecordStatus.active) CzSegment(x.id, '${x.business} — ${x.city}'),
                          ],
                          onChanged: (id) => _setCheckout(cart.checkout.copyWith(customerId: id)),
                        ),
                      ),
                      if (customer != null) ...[
                        const SizedBox(height: 10),
                        const CzDashedRule(),
                        const SizedBox(height: 10),
                        CzKeyValueRow(label: 'Contact', value: '${customer.contact} · ${customer.mobile}'),
                        CzKeyValueRow(label: 'GST no.', value: customer.gstNo ?? '—'),
                        CzKeyValueRow(
                          label: 'Outstanding',
                          value: inr(customer.outstanding),
                          divider: false,
                          trailing: CzText(
                            inr(customer.outstanding),
                            size: 12.5,
                            weight: context.cz.font.wBold,
                            tone: customer.outstanding > 0 ? CzTextTone.primary : CzTextTone.success,
                          ),
                        ),
                        if (customer.latePayer) ...[
                          const SizedBox(height: 8),
                          const CzNotice(
                            'Flagged as a late payer — approval may be held',
                            icon: CzIcons.alertTriangle,
                            tone: CzNoticeTone.error,
                            small: true,
                          ),
                        ],
                      ],
                    ],
                  ),
                ),
                CartLines(lines: cart.lines, removeNote: ''),
                PaymentModeCard(
                  cart: cart,
                  onChanged: (mode) => _setCheckout(cart.checkout.copyWith(payMode: mode)),
                ),
                DeliveryCard(
                  checkout: cart.checkout,
                  onChanged: _setCheckout,
                  lockNote: "Today's prices are locked in for this booking.",
                  remarksLabel: 'Remarks (optional)',
                  remarksHint: 'Instructions for the mill',
                ),
                SummaryCard(totals: cartTotals(cart)),
              ],
            );
          },
        ),
      ],
    );
  }
}
