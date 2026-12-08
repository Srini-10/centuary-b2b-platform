import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/api/api.dart';
import '../core/api/generated/export.dart';
import '../core/domain/ordering.dart';

// The active catalogue loads once per session and filters on the device, like the prototype's lists.
final catalogProvider = FutureProvider<Catalog>((ref) => ref.watch(apiProvider).shop.getCatalog());

CatalogProduct? productById(Catalog catalog, String id) => catalog.products.where((p) => p.id == id).firstOrNull;

List<CatalogProduct> filterProducts(Catalog catalog, {String q = '', String width = '', String categoryId = ''}) {
  final query = q.trim().toLowerCase();
  return [
    for (final p in catalog.products)
      if ((categoryId.isEmpty || p.categoryId == categoryId) &&
          (width.isEmpty || widthLabel(p.wth) == width) &&
          (query.isEmpty || '${p.name}${p.shortNo}'.toLowerCase().contains(query)))
        p,
  ];
}
