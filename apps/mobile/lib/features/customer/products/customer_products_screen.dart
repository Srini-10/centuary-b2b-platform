import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../data/catalog_repository.dart';
import '../../shared/catalog_filters.dart';
import '../../shared/load_state.dart';
import '../../shared/product_card.dart';

class CustomerProductsScreen extends ConsumerStatefulWidget {
  const CustomerProductsScreen({super.key});

  @override
  ConsumerState<CustomerProductsScreen> createState() => _CustomerProductsScreenState();
}

class _CustomerProductsScreenState extends ConsumerState<CustomerProductsScreen> {
  final _filters = CatalogFilterState();

  @override
  void dispose() {
    _filters.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final catalog = ref.watch(catalogProvider);
    return ListenableBuilder(
      listenable: _filters,
      builder: (context, _) => CzScreen(
        header: const CzMobileHeader(title: 'Products', sub: 'Prices per metre, GST extra'),
        toolbar: CatalogFilters(filters: _filters, catalog: catalog.value, style: CatalogFilterStyle.customer),
        toolbarPadding: CzInsets.none,
        padding: CzInsets.page(context, top: 6),
        onRefresh: () => ref.refresh(catalogProvider.future),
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
              return CzGridRows(
                children: [
                  for (final p in products)
                    CustomerProductCard(product: p, onOpen: () => context.go('/c/products/${p.id}')),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}
