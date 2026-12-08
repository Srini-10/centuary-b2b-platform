import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/api.dart';
import '../../../core/api/api_failure.dart';
import '../../../core/api/generated/export.dart';
import '../../../data/cart_repository.dart';
import '../../../data/orders_repository.dart';
import '../../shared/load_state.dart';
import '../../shared/order_parts.dart';

class CustomerOrderScreen extends ConsumerWidget {
  const CustomerOrderScreen({super.key, required this.id});

  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final order = ref.watch(myOrderProvider(id));
    final o = order.value;
    return CzScreen(
      header: CzMobileHeader(
        title: o?.ref ?? 'Order',
        sub: o == null ? null : orderSub(o),
        onBack: () => context.go('/c/orders'),
      ),
      onRefresh: () => ref.refresh(myOrderProvider(id).future),
      children: [
        LoadState(
          value: order,
          loading: const CzSkeletonDetail(),
          onRetry: () => ref.invalidate(myOrderProvider(id)),
          builder: (o) => _Body(order: o),
        ),
      ],
    );
  }
}

class _Body extends ConsumerStatefulWidget {
  const _Body({required this.order});

  final OrderDetail order;

  @override
  ConsumerState<_Body> createState() => _BodyState();
}

class _BodyState extends ConsumerState<_Body> {
  // Edit and cancel run one at a time; a second tap mid-request would fail the version check. Taps are ignored rather
  // than the buttons dimmed, so they don't flicker behind the confirm dialog.
  bool _busy = false;

  OrderDetail get order => widget.order;

  Future<void> _guard(Future<void> Function() action) async {
    if (_busy) return;
    _busy = true;
    try {
      await action();
    } finally {
      _busy = false;
    }
  }

  Future<void> _edit(BuildContext context, WidgetRef ref) async {
    final cart = ref.read(cartProvider).value;
    final count = cart?.lines.length ?? 0;
    // Editing replaces the cart, so a cart holding other fabrics asks first.
    if (count > 0 && cart?.editing?.id != order.id) {
      final confirmed = await showCzConfirm(
        context,
        title: 'Replace your cart?',
        body:
            'Your cart has $count line item${count > 1 ? 's' : ''}. Editing ${order.ref} puts its lines in their place.',
        confirmLabel: 'Edit order',
      );
      if (!confirmed) return;
    }
    try {
      await ref.read(cartProvider.notifier).withdraw(order);
      if (!context.mounted) return;
      showCzToast(context, 'Order moved to cart for editing');
      context.go('/c/cart');
    } catch (error) {
      if (context.mounted) showCzToast(context, ApiFailure.from(error).message, tone: CzToastTone.err);
    }
  }

  Future<void> _cancel(BuildContext context, WidgetRef ref) async {
    final confirmed = await showCzConfirm(
      context,
      title: 'Cancel this order?',
      body: '${order.ref} will be cancelled. This cannot be undone.',
      confirmLabel: 'Cancel order',
      danger: true,
    );
    if (!confirmed) return;
    try {
      await ref
          .read(apiProvider)
          .myOrders
          .cancelOrder(
            id: order.id,
            body: OrderVersion(version: order.version),
          );
      refreshOrders(ref.invalidate);
      if (context.mounted) showCzToast(context, 'Order cancelled');
    } catch (error) {
      if (context.mounted) showCzToast(context, ApiFailure.from(error).message, tone: CzToastTone.err);
    }
  }

  @override
  Widget build(BuildContext context) {
    final o = order;
    final agent = o.agent;
    return CzStack(
      gap: 12,
      children: [
        CzInline(
          gap: 7,
          children: [
            CzStatusChip(o.status.json ?? 'Unknown'),
            if (o.partial) const CzBadge('Partially approved', tone: CzBadgeTone.warn),
            if (o.payMode == PayMode.proforma) const CzBadge('Proforma advance', tone: CzBadgeTone.ok),
          ],
        ),
        ...reasonBoxes(o),
        if (o.status == OrderStatus.pendingApproval)
          Row(
            spacing: 8,
            children: [
              Expanded(
                child: CzButton(
                  label: 'Edit order',
                  icon: CzIcons.pencil,
                  size: CzButtonSize.sm,
                  variant: CzButtonVariant.outline,
                  full: true,
                  onPressed: () => _guard(() => _edit(context, ref)),
                ),
              ),
              Expanded(
                child: CzButton(
                  label: 'Cancel order',
                  icon: CzIcons.ban,
                  size: CzButtonSize.sm,
                  variant: CzButtonVariant.dangerGhost,
                  full: true,
                  onPressed: () => _guard(() => _cancel(context, ref)),
                ),
              ),
            ],
          )
        else if (![OrderStatus.rejected, OrderStatus.cancelled, OrderStatus.closed].contains(o.status))
          CzCallout(
            // Direct parties have no agent to name.
            agent == null
                ? 'Approved orders are locked. For changes, contact Centuary admin.'
                : 'Approved orders are locked. For changes, contact your agent ${agent.name} or Centuary admin.',
            icon: CzIcons.lock,
            tone: CzCalloutTone.mute,
            compact: true,
          ),
        OrderItemsCard(order: o, rejectedLabel: 'Line rejected', showSlab: true),
        PartyCard(order: o, title: 'Booked as'),
        FulfilmentCard(order: o, title: 'Fulfilment details', customer: true),
        PackingSlipsCard(order: o),
        PaymentSummaryCard(order: o),
        OrderDocumentsCard(order: o),
        TimelineCard(order: o),
      ],
    );
  }
}
