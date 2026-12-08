import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/api.dart';
import '../../core/api/api_failure.dart';
import '../../core/api/generated/export.dart';
import '../../data/catalog_repository.dart';
import '../../data/requests_repository.dart';
import 'load_state.dart';
import 'requester_select.dart';

// The current rate card, for every category or a few; resolves to the new request's number once it is sent.
Future<String?> showPricelistRequestSheet(BuildContext context, {required bool agent}) =>
    presentCzSheet<String>(context, (_) => _PricelistSheet(agent: agent));

class _PricelistSheet extends ConsumerStatefulWidget {
  const _PricelistSheet({required this.agent});

  final bool agent;

  @override
  ConsumerState<_PricelistSheet> createState() => _PricelistSheetState();
}

class _PricelistSheetState extends ConsumerState<_PricelistSheet> {
  final _notes = TextEditingController();
  String? _for;
  List<String> _categories = [];
  bool _busy = false;

  @override
  void dispose() {
    _notes.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    setState(() => _busy = true);
    try {
      final sent = await ref
          .read(apiProvider)
          .myRequests
          .requestPricelist(
            body: PricelistInput(
              forSelf: _for == selfRequester,
              customerId: _for == selfRequester ? null : _for,
              notes: _notes.text.trim(),
              categoryIds: _categories,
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

  @override
  Widget build(BuildContext context) {
    final catalog = ref.watch(catalogProvider);
    final ready = !widget.agent || _for != null;
    return CzSheet(
      title: 'Request pricelist',
      icon: CzIcons.fileSpreadsheet,
      actions: [
        CzButton(label: 'Cancel', variant: CzButtonVariant.ghost, onPressed: () => Navigator.of(context).pop()),
        CzButton(label: 'Send request', icon: CzIcons.send, onPressed: ready && !_busy ? _send : null),
      ],
      child: LoadState(
        value: catalog,
        loading: const CzSkeletonList(count: 4, hasTrailing: false),
        onRetry: () => ref.invalidate(catalogProvider),
        builder: (c) => CzStack(
          gap: 12,
          children: [
            if (widget.agent) RequesterSelect(value: _for, onChanged: (next) => setState(() => _for = next)),
            CzField(
              label: 'Categories',
              hint: 'Leave empty for the full rate card',
              child: CzMultiSelect<String>(
                value: _categories,
                placeholder: 'All categories',
                options: [for (final category in c.categories) CzSegment(category.id, category.name)],
                onChanged: (next) => setState(() => _categories = next),
              ),
            ),
            CzField(
              label: 'Notes',
              child: CzTextArea(
                controller: _notes,
                rows: 2,
                placeholder: widget.agent
                    ? 'Why the party needs the rate card'
                    : 'e.g. Need rates for the festive season order',
              ),
            ),
          ],
        ),
      ),
    );
  }
}
