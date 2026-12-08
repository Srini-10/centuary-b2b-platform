import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/api/generated/export.dart';
import '../../data/requests_repository.dart';
import 'load_state.dart';
import 'pricelist_request_sheet.dart';
import 'sample_request_sheet.dart';

enum RequestTab {
  samples('Sample requests'),
  pricelists('Pricelist requests');

  const RequestTab(this.label);
  final String label;
}

// Both roles' sample and pricelist requests with a two-tab switch. Tapping any item displays full details.
class RequestsPanel extends ConsumerStatefulWidget {
  const RequestsPanel({super.key, required this.agent, this.initialTab = RequestTab.samples});

  final bool agent;
  final RequestTab initialTab;

  @override
  ConsumerState<RequestsPanel> createState() => _RequestsPanelState();
}

class _RequestsPanelState extends ConsumerState<RequestsPanel> {
  late RequestTab _tab = widget.initialTab;

  Future<void> _request(BuildContext context, String kind, Future<String?> Function() sheet) async {
    final sent = await sheet();
    if (sent != null && context.mounted) showCzToast(context, '$kind request $sent sent');
  }

  @override
  Widget build(BuildContext context) {
    final requests = ref.watch(myRequestsProvider);
    return CzStack(
      gap: 12,
      children: [
        CzSegmentedControl<RequestTab>(
          expand: true,
          segments: const [
            CzSegment(RequestTab.samples, 'Sample requests'),
            CzSegment(RequestTab.pricelists, 'Pricelist requests'),
          ],
          value: _tab,
          onChanged: (next) => setState(() => _tab = next),
        ),
        if (_tab == RequestTab.samples) ...[
          CzButton(
            label: 'Request a sample',
            icon: CzIcons.flaskConical,
            full: true,
            onPressed: () => _request(context, 'Sample', () => showSampleRequestSheet(context, agent: widget.agent)),
          ),
          LoadState(
            value: requests,
            loading: const CzSkeletonList(count: 4),
            onRetry: () => ref.invalidate(myRequestsProvider),
            builder: (r) => r.samples.isEmpty
                ? CzEmptyState(
                    icon: CzIcons.flaskConical,
                    title: widget.agent ? 'No sample requests' : 'No sample requests yet',
                    body: widget.agent
                        ? 'Ask the mill for a swatch before your customer commits to a bulk order.'
                        : 'Ask Centuary for a swatch of any fabric before placing a bulk order.',
                  )
                : CzCard(
                    pad: 6,
                    child: Column(children: [for (final s in r.samples) _sample(context, s)]),
                  ),
          ),
          if (!widget.agent)
            const CzIconNote(
              'Samples are dispatched free of cost. Your agent is notified of every request.',
              icon: CzIcons.info,
            ),
        ] else ...[
          CzButton(
            label: 'Request pricelist',
            icon: CzIcons.fileSpreadsheet,
            full: true,
            onPressed: () => _request(context, 'Pricelist', () => showPricelistRequestSheet(context, agent: widget.agent)),
          ),
          LoadState(
            value: requests,
            loading: const CzSkeletonList(count: 4),
            onRetry: () => ref.invalidate(myRequestsProvider),
            builder: (r) => r.pricelists.isEmpty
                ? CzEmptyState(
                    icon: CzIcons.fileSpreadsheet,
                    title: widget.agent ? 'No pricelist requests' : 'No pricelist requests yet',
                    body: widget.agent
                        ? 'Ask for the current rate card for yourself or a party.'
                        : 'Ask for the current rate card — for all fabrics or just the categories you buy.',
                  )
                : CzCard(
                    pad: 6,
                    child: Column(children: [for (final p in r.pricelists) _pricelist(context, p)]),
                  ),
          ),
          if (!widget.agent)
            const CzIconNote(
              'Rate cards are issued by Centuary office with current product rates and terms.',
              icon: CzIcons.info,
            ),
        ],
      ],
    );
  }

  String _who(bool forSelf, String? business) => forSelf ? 'Self' : business ?? '';

  Widget _sample(BuildContext context, SampleRequest s) {
    final names = [for (final p in s.products) p.name];
    return CzListRow(
      icon: CzIcons.flaskConical,
      title: widget.agent
          ? '${s.ref} · ${names.join(', ')}'
          : '${names.first}${names.length > 1 ? ' +${names.length - 1} more' : ''}',
      sub: widget.agent ? _who(s.forSelf, s.business) : '${s.ref} · ${fmtDate(s.createdAt)}',
      trailing: CzStatusChip(s.status.json ?? 'Unknown', kind: CzStatusKind.sample, small: true),
      chevron: true,
      onTap: () {
        final path = widget.agent ? '/a/account/samples/${s.id}' : '/c/account/samples/${s.id}';
        context.push(path, extra: s);
      },
    );
  }

  Widget _pricelist(BuildContext context, PricelistRequest p) {
    final categories = p.categories.isEmpty ? 'All categories' : p.categories.map((c) => c.name).join(', ');
    final chip = CzStatusChip(p.status.json ?? 'Unknown', kind: CzStatusKind.pricelist, small: true);
    return CzListRow(
      icon: CzIcons.fileSpreadsheet,
      title: widget.agent ? '${p.ref} · $categories' : categories,
      sub: widget.agent ? '${_who(p.forSelf, p.business)} · ${fmtDate(p.createdAt)}' : '${p.ref} · ${fmtDate(p.createdAt)}',
      trailing: chip,
      chevron: true,
      onTap: () {
        final path = widget.agent ? '/a/account/pricelists/${p.id}' : '/c/account/pricelists/${p.id}';
        context.push(path, extra: p);
      },
    );
  }
}
