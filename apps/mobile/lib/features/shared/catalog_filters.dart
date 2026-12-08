import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';

import '../../core/api/generated/export.dart';

enum CatalogFilterStyle { customer, agent }

// Search, width and category for a catalogue screen; kept while the tab lives so back from a product keeps them.
class CatalogFilterState extends ChangeNotifier {
  final search = TextEditingController();
  String width = '';
  String category = '';

  String get q => search.text;

  CatalogFilterState() {
    search.addListener(notifyListeners);
  }

  void setWidth(String value) {
    width = value;
    notifyListeners();
  }

  void setCategory(String value) {
    category = value;
    notifyListeners();
  }

  void clear() {
    search.clear();
    width = '';
    category = '';
    notifyListeners();
  }

  @override
  void dispose() {
    search.dispose();
    super.dispose();
  }
}

class CatalogFilters extends StatelessWidget {
  const CatalogFilters({super.key, required this.filters, required this.catalog, required this.style});

  final CatalogFilterState filters;
  final Catalog? catalog;
  final CatalogFilterStyle style;

  @override
  Widget build(BuildContext context) {
    final agent = style == CatalogFilterStyle.agent;
    return CzCatalogToolbar(
      agent: agent,
      search: CzSearchBar(controller: filters.search, placeholder: 'Search fabrics, short no.', prominent: true),
      widths: CzFilterChips<String>(
        scroll: true,
        value: filters.width,
        onChanged: filters.setWidth,
        options: [
          const CzSegment('', 'All widths'),
          for (final w in catalog?.widths ?? const <String>[]) CzSegment(w, w),
        ],
      ),
      categories: CzFilterChips<String>(
        scroll: true,
        variant: CzChipVariant.category,
        value: filters.category,
        // The agent's chips toggle: tapping the selected one clears it.
        onChanged: (id) => filters.setCategory(agent && id == filters.category ? '' : id),
        options: [
          const CzSegment('', 'All'),
          for (final c in catalog?.categories ?? const <CatalogCategory>[]) CzSegment(c.id, c.name),
        ],
      ),
    );
  }
}
