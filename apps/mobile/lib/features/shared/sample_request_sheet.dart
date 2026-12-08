import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/api.dart';
import '../../core/api/api_failure.dart';
import '../../core/api/generated/export.dart';
import '../../core/domain/ordering.dart';
import '../../data/catalog_repository.dart';
import '../../data/requests_repository.dart';
import 'load_state.dart';
import 'requester_select.dart';

// A swatch before a bulk order; resolves to the new request's number once it is sent.
Future<String?> showSampleRequestSheet(
  BuildContext context, {
  required bool agent,
  List<String> initialProductIds = const [],
}) =>
    presentCzSheet<String>(
      context,
      (_) => _SampleSheet(agent: agent, initialProductIds: initialProductIds),
    );

class _SampleSheet extends ConsumerStatefulWidget {
  const _SampleSheet({required this.agent, this.initialProductIds = const []});

  final bool agent;
  final List<String> initialProductIds;

  @override
  ConsumerState<_SampleSheet> createState() => _SampleSheetState();
}

class _SampleSheetState extends ConsumerState<_SampleSheet> {
  final _notes = TextEditingController();
  String? _for;
  late List<String> _fabrics = [...widget.initialProductIds];
  bool _busy = false;

  @override
  void dispose() {
    _notes.dispose();
    super.dispose();
  }

  bool get _ready => (!widget.agent || _for != null) && _fabrics.isNotEmpty;

  Future<void> _send() async {
    setState(() => _busy = true);
    try {
      final sent = await ref
          .read(apiProvider)
          .myRequests
          .requestSample(
            body: SampleInput(
              forSelf: _for == selfRequester,
              customerId: _for == selfRequester ? null : _for,
              notes: _notes.text.trim(),
              productIds: _fabrics,
            ),
          );
      refreshRequests(ref.invalidate);
      if (mounted) Navigator.of(context).pop(sent.ref);
    } catch (error) {
      if (!mounted) return;
      setState(() => _busy = false);
      showCzToast(context, ApiFailure.from(error).message, tone: CzToastTone.err);
    }
  }

  Future<void> _openFabricPicker(Catalog catalog) async {
    final next = await presentCzSheet<List<String>>(
      context,
      (_) => _FabricPickerSheet(
        catalog: catalog,
        initialSelected: _fabrics,
      ),
    );
    if (next != null && mounted) {
      setState(() => _fabrics = next);
    }
  }

  @override
  Widget build(BuildContext context) {
    final catalog = ref.watch(catalogProvider);
    return CzSheet(
      title: 'Request a sample',
      icon: CzIcons.flaskConical,
      actions: [
        CzButton(label: 'Cancel', variant: CzButtonVariant.ghost, onPressed: () => Navigator.of(context).pop()),
        CzButton(label: 'Send request', icon: CzIcons.send, onPressed: _ready && !_busy ? _send : null),
      ],
      child: LoadState(
        value: catalog,
        loading: const CzSkeletonList(count: 4, hasTrailing: false),
        onRetry: () => ref.invalidate(catalogProvider),
        builder: (c) {
          return CzStack(
            gap: 12,
            children: [
              if (widget.agent) RequesterSelect(value: _for, onChanged: (next) => setState(() => _for = next)),
              CzField(
                label: 'Fabrics',
                required: true,
                hint: 'Pick as many qualities as you need from the catalogue',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    CzCard(
                      pad: 12,
                      onTap: () => _openFabricPicker(c),
                      child: Row(
                        spacing: 10,
                        children: [
                          const CzIcon(CzIcons.package, size: 20),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                CzText(
                                  _fabrics.isEmpty
                                      ? 'Browse fabrics from catalogue'
                                      : '${_fabrics.length} fabric${_fabrics.length > 1 ? 's' : ''} selected',
                                  size: 13,
                                  weight: _fabrics.isEmpty ? 400 : 600,
                                ),
                                CzText(
                                  _fabrics.isEmpty
                                      ? 'Tap to search & select fabrics with photos and specs'
                                      : 'Tap to add more or change selection',
                                  size: 11,
                                  tone: CzTextTone.soft,
                                ),
                              ],
                            ),
                          ),
                          CzButton(
                            label: _fabrics.isEmpty ? 'Browse' : 'Edit',
                            size: CzButtonSize.sm,
                            variant: CzButtonVariant.outline,
                            onPressed: () => _openFabricPicker(c),
                          ),
                        ],
                      ),
                    ),
                    if (_fabrics.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      CzStack(
                        gap: 6,
                        children: [
                          for (final id in _fabrics)
                            Builder(
                              builder: (context) {
                                final p = productById(c, id);
                                if (p == null) return const SizedBox.shrink();
                                return CzCard(
                                  pad: 8,
                                  child: Row(
                                    spacing: 10,
                                    children: [
                                      CzProductImage(height: 42, width: 42, url: p.imageUrl),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            CzText(p.name, size: 12.5, weight: 600),
                                            CzText(
                                              '${p.shortNo} · Wth ${qtyText(p.wth)} · ${unitAbbr(p.unit)}',
                                              size: 11,
                                              tone: CzTextTone.soft,
                                            ),
                                          ],
                                        ),
                                      ),
                                      CzIconButton(
                                        icon: CzIcons.x,
                                        label: 'Remove fabric',
                                        size: 16,
                                        onTap: () => setState(() => _fabrics.remove(id)),
                                      ),
                                    ],
                                  ),
                                );
                              },
                            ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
              CzField(
                label: 'Notes',
                child: CzTextArea(
                  controller: _notes,
                  rows: 2,
                  placeholder: widget.agent ? 'Why the buyer needs this swatch' : 'Anything the mill should know',
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _FabricPickerSheet extends StatefulWidget {
  const _FabricPickerSheet({
    required this.catalog,
    required this.initialSelected,
  });

  final Catalog catalog;
  final List<String> initialSelected;

  @override
  State<_FabricPickerSheet> createState() => _FabricPickerSheetState();
}

class _FabricPickerSheetState extends State<_FabricPickerSheet> {
  late List<String> _selected = [...widget.initialSelected];
  final _search = TextEditingController();
  String _category = '';
  String _width = '';

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  void _toggle(String id) {
    setState(() {
      if (_selected.contains(id)) {
        _selected.remove(id);
      } else {
        _selected.add(id);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final filtered = filterProducts(
      widget.catalog,
      q: _search.text.trim(),
      width: _width,
      categoryId: _category,
    );

    return CzSheet(
      title: 'Choose fabrics',
      icon: CzIcons.layers,
      actions: [
        CzButton(
          label: 'Done',
          icon: CzIcons.check,
          onPressed: () => Navigator.of(context).pop(_selected),
        ),
      ],
      footer: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            spacing: 6,
            children: [
              CzButton(
                label: 'Select all',
                size: CzButtonSize.sm,
                variant: CzButtonVariant.ghost,
                onPressed: () => setState(() => _selected = [for (final p in filtered) p.id]),
              ),
              CzButton(
                label: 'Clear all',
                size: CzButtonSize.sm,
                variant: CzButtonVariant.ghost,
                onPressed: () => setState(() => _selected.clear()),
              ),
            ],
          ),
          CzButton(
            label: _selected.isEmpty
                ? 'Done'
                : 'Confirm (${_selected.length} fabric${_selected.length > 1 ? 's' : ''})',
            size: CzButtonSize.sm,
            icon: CzIcons.check,
            onPressed: () => Navigator.of(context).pop(_selected),
          ),
        ],
      ),
      child: CzStack(
        gap: 10,
        children: [
          CzSearchBar(
            controller: _search,
            placeholder: 'Search fabrics, short no.',
            onChanged: (_) => setState(() {}),
          ),
          if (widget.catalog.categories.isNotEmpty)
            CzFilterChips<String>(
              scroll: true,
              variant: CzChipVariant.category,
              value: _category,
              onChanged: (id) => setState(() => _category = id == _category ? '' : id),
              options: [
                const CzSegment('', 'All categories'),
                for (final cat in widget.catalog.categories) CzSegment(cat.id, cat.name),
              ],
            ),
          if (widget.catalog.widths.isNotEmpty)
            CzFilterChips<String>(
              scroll: true,
              value: _width,
              onChanged: (w) => setState(() => _width = w == _width ? '' : w),
              options: [
                const CzSegment('', 'All widths'),
                for (final w in widget.catalog.widths) CzSegment(w, w),
              ],
            ),
          if (filtered.isEmpty)
            const CzEmptyState(
              icon: CzIcons.package,
              title: 'No fabrics match',
              body: 'Try another search, category or width.',
            )
          else
            CzStack(
              gap: 8,
              children: [
                for (final p in filtered)
                  Builder(
                    builder: (context) {
                      final isChosen = _selected.contains(p.id);
                      return CzProductRow(
                        name: p.name,
                        line: '${p.shortNo} · Wth ${qtyText(p.wth)} · ${unitAbbr(p.unit)}',
                        price: inr(p.price),
                        per: '/${unitAbbr(p.unit)}',
                        imageUrl: p.imageUrl,
                        onTap: () => _toggle(p.id),
                        action: isChosen
                            ? CzBadge('Selected', tone: CzBadgeTone.ok)
                            : CzAddButton(
                                minWidth: 50,
                                onPressed: () => _toggle(p.id),
                              ),
                      );
                    },
                  ),
              ],
            ),
        ],
      ),
    );
  }
}
