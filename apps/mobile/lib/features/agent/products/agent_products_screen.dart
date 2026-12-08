import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/domain/ordering.dart';
import '../../../data/cart_repository.dart';
import '../../../data/catalog_repository.dart';
import '../../shared/catalog_filters.dart';
import '../../shared/load_state.dart';

class AgentProductsScreen extends ConsumerStatefulWidget {
  const AgentProductsScreen({super.key});

  @override
  ConsumerState<AgentProductsScreen> createState() => _AgentProductsScreenState();
}

class _AgentProductsScreenState extends ConsumerState<AgentProductsScreen> {
  final _filters = CatalogFilterState();

  @override
  void dispose() {
    _filters.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final catalog = ref.watch(catalogProvider);
    final cart = ref.watch(cartProvider).value;
    final lines = cart?.lines ?? const [];
    return ListenableBuilder(
      listenable: _filters,
      builder: (context, _) => CzScreen(
        header: const CzMobileHeader(title: 'Products', sub: 'Build an order for any of your customers'),
        toolbar: CatalogFilters(filters: _filters, catalog: catalog.value, style: CatalogFilterStyle.agent),
        toolbarPadding: CzInsets.none,
        padding: CzInsets.page(context, top: 8, bottom: lines.isEmpty ? 16 : 76),
        gap: 10,
        onRefresh: () => ref.refresh(catalogProvider.future),
        overlay: lines.isEmpty
            ? null
            : CzFloatingButton(
                label:
                    'View cart — ${lines.length} item${lines.length > 1 ? 's' : ''} · ${inr(cartTotals(cart!).total)}',
                icon: CzIcons.shoppingCart,
                onPressed: () => context.go('/a/cart'),
              ),
        children: [
          LoadState(
            value: catalog,
            loading: const CzSkeletonProductGrid(),
            onRetry: () => ref.invalidate(catalogProvider),
            builder: (catalog) {
              final products = filterProducts(
                catalog,
                q: _filters.q,
                width: _filters.width,
                categoryId: _filters.category,
              );
              if (products.isEmpty) {
                return CzEmptyState(
                  icon: CzIcons.package,
                  title: 'No fabrics match',
                  body: 'Try another search, category or width.',
                  action: CzButton(
                    label: 'Clear filters',
                    size: CzButtonSize.sm,
                    variant: CzButtonVariant.outline,
                    onPressed: _filters.clear,
                  ),
                );
              }
              return CzStack(
                gap: 10,
                children: [
                  for (final p in products)
                    Builder(
                      builder: (context) {
                        final inCart = roundQty(
                          lines.where((l) => l.productId == p.id).fold<num>(0, (sum, l) => sum + l.qty),
                        );
                        void open() => context.go('/a/products/${p.id}');
                        return CzProductRow(
                          name: p.name,
                          line: '${p.shortNo} · Wth ${qtyText(p.wth)} · ${p.unit.json ?? 'Unknown'}',
                          price: inr(p.price),
                          per: '/${unitAbbr(p.unit)}',
                          imageUrl: p.imageUrl,
                          onTap: open,
                          action: inCart > 0
                              ? CzBadge('${qtyText(inCart)} ${unitAbbr(p.unit)} in cart', tone: CzBadgeTone.ok)
                              : CzAddButton(onPressed: open, minWidth: 62),
                        );
                      },
                    ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}
