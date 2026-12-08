import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/generated/export.dart';
import '../../../core/domain/ordering.dart';
import '../../../data/orders_repository.dart';
import '../../shared/load_state.dart';

class AgentOrdersScreen extends ConsumerStatefulWidget {
  const AgentOrdersScreen({super.key});

  @override
  ConsumerState<AgentOrdersScreen> createState() => _AgentOrdersScreenState();
}

class _AgentOrdersScreenState extends ConsumerState<AgentOrdersScreen> {
  // Kept while the tab lives, so back from an order keeps the search and status.
  final _search = TextEditingController();
  String _status = '';

  @override
  void initState() {
    super.initState();
    _search.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  void _clear() => setState(() {
    _search.clear();
    _status = '';
  });

  @override
  Widget build(BuildContext context) {
    final orders = ref.watch(myOrdersProvider);
    final rows = filterOrders(
      orders.value?.items ?? const [],
      status: _status.isEmpty ? null : OrderStatus.fromJson(_status),
      q: _search.text,
    );
    return CzScreen(
      header: CzMobileHeader(title: 'Orders', sub: '${rows.length} for your customers'),
      toolbar: CzStack(
        gap: 9,
        children: [
          CzSearchBar(controller: _search, placeholder: 'Search order, request or customer', prominent: true),
          CzFilterChips<String>(
            scroll: true,
            variant: CzChipVariant.category,
            value: _status,
            // Tapping the selected status clears it, as in the prototype.
            onChanged: (status) => setState(() => _status = status == _status ? '' : status),
            options: [const CzSegment('', 'All'), for (final s in allStatuses) CzSegment(s, s)],
          ),
        ],
      ),
      padding: CzInsets.page(context, top: 10),
      onRefresh: () => ref.refresh(myOrdersProvider.future),
      children: [
        LoadState(
          value: orders,
          loading: const CzSkeletonList(count: 6),
          onRetry: () => ref.invalidate(myOrdersProvider),
          builder: (_) => rows.isEmpty
              ? CzEmptyState(
                  icon: CzIcons.clipboardList,
                  title: 'No orders match',
                  body: 'Try another status or clear the search.',
                  action: CzButton(
                    label: 'Clear filters',
                    size: CzButtonSize.sm,
                    variant: CzButtonVariant.outline,
                    onPressed: _clear,
                  ),
                )
              : CzCard(
                  pad: 6,
                  child: Column(
                    children: [
                      for (final o in rows)
                        CzOrderRow(
                          icon: CzIcons.clipboardList,
                          title: o.ref,
                          sub: '${o.business} · ${fmtDate(o.orderedAt ?? o.placedAt)}',
                          value: inr(o.value),
                          status: o.status.json ?? 'Unknown',
                          partiallyPacked: isPartiallyPackedMetres(o.orderedMetres, o.packedMetres, o.status),
                          packingLabel: o.packedMetres > 0 ? packingProgressLabel(o.orderedMetres, o.packedMetres) : null,
                          large: true,
                          onTap: () => context.go('/a/orders/${o.id}'),
                        ),
                    ],
                  ),
                ),
        ),
      ],
    );
  }
}
