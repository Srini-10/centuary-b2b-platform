import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/generated/export.dart';
import '../../../data/orders_repository.dart';
import '../../shared/load_state.dart';
import '../../shared/order_parts.dart';

// Read-only for the agent; reject and hold reasons show as they do for the customer.
class AgentOrderScreen extends ConsumerWidget {
  const AgentOrderScreen({super.key, required this.id});

  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final order = ref.watch(myOrderProvider(id));
    final o = order.value;
    return CzScreen(
      header: CzMobileHeader(
        title: o?.ref ?? 'Order',
        sub: o == null ? null : orderSub(o),
        onBack: () => context.go('/a/orders'),
      ),
      onRefresh: () => ref.refresh(myOrderProvider(id).future),
      children: [
        LoadState(
          value: order,
          loading: const CzSkeletonDetail(),
          onRetry: () => ref.invalidate(myOrderProvider(id)),
          builder: (o) => CzStack(
            gap: 12,
            children: [
              CzInline(
                gap: 7,
                children: [
                  CzStatusChip(o.status.json ?? 'Unknown'),
                  if (o.partial) const CzBadge('Partial', tone: CzBadgeTone.warn),
                  CzBadge(
                    o.payMode.json ?? 'Unknown',
                    tone: o.payMode == PayMode.proforma ? CzBadgeTone.ok : CzBadgeTone.mute,
                  ),
                ],
              ),
              ...reasonBoxes(o),
              PartyCard(order: o, title: o.customer.business),
              OrderItemsCard(order: o, rejectedLabel: 'Rejected'),
              FulfilmentCard(order: o, title: 'Fulfilment'),
              PackingSlipsCard(order: o),
              PaymentSummaryCard(order: o),
              OrderDocumentsCard(order: o, agent: true),
              TimelineCard(order: o),
            ],
          ),
        ),
      ],
    );
  }
}
