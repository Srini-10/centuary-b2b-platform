import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/api/generated/export.dart';
import '../../data/requests_repository.dart';
import 'call.dart';
import 'load_state.dart';

class SampleRequestDetailScreen extends ConsumerWidget {
  const SampleRequestDetailScreen({super.key, required this.id, this.initial, required this.backPath});

  final String id;
  final SampleRequest? initial;
  final String backPath;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final sampleAsync = ref.watch(sampleRequestProvider(id));
    final sample = sampleAsync.value ?? initial;

    return CzScreen(
      header: CzMobileHeader(
        title: sample?.ref ?? 'Sample request',
        sub: sample == null ? null : fmtDate(sample.createdAt),
        onBack: () => context.canPop() ? context.pop() : context.go(backPath),
      ),
      onRefresh: () => ref.refresh(myRequestsProvider.future),
      children: [
        if (sample != null)
          _Content(sample: sample)
        else
          LoadState(
            value: sampleAsync,
            loading: const CzSkeletonDetail(items: 2),
            onRetry: () => ref.invalidate(myRequestsProvider),
            builder: (s) => s != null
                ? _Content(sample: s)
                : const CzEmptyState(
                    icon: CzIcons.flaskConical,
                    title: 'Sample request not found',
                    body: 'The requested sample could not be found.',
                  ),
          ),
      ],
    );
  }
}

class _Content extends StatelessWidget {
  const _Content({required this.sample});

  final SampleRequest sample;

  Widget? _statusCallout(SampleStatus status) {
    switch (status) {
      case SampleStatus.requested:
        return const CzCallout(
          'Sample request submitted to Centuary. Our dispatch team is preparing your swatches.',
          icon: CzIcons.clock,
          tone: CzCalloutTone.pending,
        );
      case SampleStatus.approved:
        return const CzCallout(
          'Sample request approved. Cutting and packaging in progress.',
          icon: CzIcons.checkCircle2,
          tone: CzCalloutTone.info,
        );
      case SampleStatus.dispatched:
        return const CzCallout(
          'Sample swatches dispatched to delivery address.',
          icon: CzIcons.packageCheck,
          tone: CzCalloutTone.success,
        );
      case SampleStatus.closed:
        return const CzCallout(
          'This sample request has been fulfilled and closed.',
          icon: CzIcons.check,
          tone: CzCalloutTone.mute,
        );
      case SampleStatus.rejected:
        return const CzCallout(
          'This sample request could not be fulfilled at this time.',
          icon: CzIcons.xCircle,
          tone: CzCalloutTone.error,
        );
      case SampleStatus.$unknown:
        return null;
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final callout = _statusCallout(sample.status);

    return CzStack(
      gap: 12,
      children: [
        CzInline(
          gap: 7,
          children: [
            CzStatusChip(sample.status.json ?? 'Unknown', kind: CzStatusKind.sample),
            if (sample.forSelf) const CzBadge('Self', tone: CzBadgeTone.ok),
          ],
        ),
        ?callout,
        CzCard(
          pad: 12,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const CzSectionTitle('Overview'),
              CzKeyValueRow(label: 'Reference', value: sample.ref),
              CzKeyValueRow(label: 'Date requested', value: fmtDate(sample.createdAt)),
              if (sample.dispatchedAt case final dispatchedAt?)
                CzKeyValueRow(label: 'Date dispatched', value: fmtDate(dispatchedAt)),
              CzKeyValueRow(label: 'Raised by', value: sample.raisedBy),
              CzKeyValueRow(label: 'Requested for', value: sample.forSelf ? 'Self' : (sample.business ?? '—')),
              if (sample.customerId != null && sample.customerId!.isNotEmpty)
                CzKeyValueRow(label: 'Customer ID', value: sample.customerId!),
              if (sample.agentName != null && sample.agentName!.isNotEmpty)
                CzKeyValueRow(label: 'Sales agent', value: sample.agentName!, divider: false),
            ],
          ),
        ),
        CzCard(
          pad: 12,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const CzSectionTitle('Requested fabrics'),
              for (final product in sample.products)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const CzIcon(CzIcons.package, size: 16, tone: CzIconTone.faint),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              product.name,
                              style: czTextStyle(size: 13, weight: t.font.wSemi, color: c.text),
                            ),
                            if (product.shortNo != null && product.shortNo!.isNotEmpty)
                              Padding(
                                padding: const EdgeInsets.only(top: 2),
                                child: Text(
                                  product.shortNo!,
                                  style: czTextStyle(size: 11, weight: 400, color: c.textMid),
                                ),
                              ),
                          ],
                        ),
                      ),
                      if (product.price case final price?)
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            CzText(inr(price), size: 13, weight: 700, numeric: true),
                            if ((product.unit ?? '').isNotEmpty)
                              Text('/ ${product.unit}', style: czTextStyle(size: 10.5, weight: 400, color: c.textMid)),
                          ],
                        ),
                    ],
                  ),
                ),
              if (sample.products.any((p) => p.price != null)) ...[
                const Divider(height: 20),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Total listed rates',
                        style: czTextStyle(size: 12.5, weight: t.font.wSemi, color: c.text),
                      ),
                    ),
                    CzText(
                      inr(sample.products.fold<double>(0, (sum, p) => sum + (p.price ?? 0))),
                      size: 13,
                      weight: 700,
                      numeric: true,
                    ),
                  ],
                ),
              ],
              if (sample.colour.isNotEmpty) ...[
                const SizedBox(height: 6),
                CzKeyValueRow(label: 'Shade / Colour preference', value: sample.colour, divider: false),
              ],
            ],
          ),
        ),
        CzCard(
          pad: 12,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const CzSectionTitle('Delivery details'),
              if (sample.business != null && sample.business!.isNotEmpty)
                CzKeyValueRow(label: 'Party / Business', value: sample.business!),
              if (sample.contact != null && sample.contact!.isNotEmpty)
                CzKeyValueRow(label: 'Contact person', value: sample.contact!),
              if (sample.mobile != null && sample.mobile!.isNotEmpty)
                CzKeyValueRow(
                  label: 'Mobile',
                  value: sample.mobile!,
                  trailing: CzInline(
                    gap: 8,
                    children: [
                      Text(
                        sample.mobile!,
                        style: czTextStyle(size: 12.5, weight: t.font.wSemi, color: c.text),
                      ),
                      CzButton(
                        label: 'Call',
                        icon: CzIcons.phone,
                        size: CzButtonSize.sm,
                        variant: CzButtonVariant.outline,
                        onPressed: () => callNumber(context, sample.mobile!),
                      ),
                    ],
                  ),
                ),
              if (sample.city != null && sample.city!.isNotEmpty) CzKeyValueRow(label: 'City', value: sample.city!),
              if (sample.address != null && sample.address!.isNotEmpty)
                CzKeyValueRow(label: 'Address', value: sample.address!, divider: false),
            ],
          ),
        ),
        if (sample.notes.isNotEmpty)
          CzCard(
            pad: 12,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const CzSectionTitle('Remarks'),
                Text(sample.notes, style: czTextStyle(size: 12.5, weight: 400, color: c.textMid, height: 1.5)),
              ],
            ),
          ),
      ],
    );
  }
}
