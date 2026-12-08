import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/generated/export.dart';
import '../../../core/domain/ordering.dart';
import '../../../data/orders_repository.dart';
import '../../shared/load_state.dart';

class CustomerOrdersScreen extends ConsumerStatefulWidget {
  const CustomerOrdersScreen({super.key});

  @override
  ConsumerState<CustomerOrdersScreen> createState() => _CustomerOrdersScreenState();
}

class _CustomerOrdersScreenState extends ConsumerState<CustomerOrdersScreen> {
  // Kept while the tab lives, so back from an order keeps the filter.
  String _status = '';

  @override
  Widget build(BuildContext context) {
    final orders = ref.watch(myOrdersProvider);
    return CzScreen(
      header: const CzMobileHeader(title: 'My orders', sub: 'Track every order to delivery'),
      toolbar: CzFilterChips<String>(
        scroll: true,
        variant: CzChipVariant.status,
        value: _status,
        onChanged: (status) => setState(() => _status = status),
        options: [const CzSegment('', 'All'), for (final s in allStatuses) CzSegment(s, s)],
      ),
      toolbarPadding: CzInsets.page(context, top: 10, bottom: 8),
      padding: CzInsets.page(context, top: 4),
      onRefresh: () => ref.refresh(myOrdersProvider.future),
      children: [
        LoadState(
          value: orders,
          loading: const CzSkeletonList(count: 6),
          onRetry: () => ref.invalidate(myOrdersProvider),
          builder: (page) {
            final rows = filterOrders(page.items, status: _status.isEmpty ? null : OrderStatus.fromJson(_status));
            if (rows.isEmpty) {
              return CzEmptyState(
                icon: CzIcons.fileText,
                title: 'No orders in this status',
                action: CzButton(
                  label: 'Show all',
                  size: CzButtonSize.sm,
                  variant: CzButtonVariant.outline,
                  onPressed: () => setState(() => _status = ''),
                ),
              );
            }
            return CzCard(
              pad: 6,
              child: Column(
                children: [
                  for (final o in rows)
                    CzOrderRow(
                      icon: CzIcons.shoppingCart,
                      title: o.ref,
                      sub: '${fmtDate(o.orderedAt ?? o.placedAt)} · ${o.itemCount} item${o.itemCount > 1 ? 's' : ''}',
                      value: inr(o.value),
                      status: o.status.json ?? 'Unknown',
                      partiallyPacked: isPartiallyPackedMetres(o.orderedMetres, o.packedMetres, o.status),
                      packingLabel: o.packedMetres > 0 ? packingProgressLabel(o.orderedMetres, o.packedMetres) : null,
                      onTap: () => context.go('/c/orders/${o.id}'),
                    ),
                ],
              ),
            );
          },
        ),
      ],
    );
  }
}
