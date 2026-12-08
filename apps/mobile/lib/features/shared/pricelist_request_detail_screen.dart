import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/api/api.dart';
import '../../core/api/generated/export.dart';
import '../../data/requests_repository.dart';
import 'call.dart';
import 'documents.dart';
import 'load_state.dart';

class PricelistRequestDetailScreen extends ConsumerWidget {
  const PricelistRequestDetailScreen({super.key, required this.id, this.initial, required this.backPath});

  final String id;
  final PricelistRequest? initial;
  final String backPath;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pricelistAsync = ref.watch(pricelistRequestProvider(id));
    final pricelist = pricelistAsync.value ?? initial;

    return CzScreen(
      header: CzMobileHeader(
        title: pricelist?.ref ?? 'Pricelist request',
        sub: pricelist == null ? null : fmtDate(pricelist.createdAt),
        onBack: () => context.canPop() ? context.pop() : context.go(backPath),
      ),
      onRefresh: () => ref.refresh(myRequestsProvider.future),
      children: [
        if (pricelist != null)
          _Content(pricelist: pricelist)
        else
          LoadState(
            value: pricelistAsync,
            loading: const CzSkeletonDetail(items: 2),
            onRetry: () => ref.invalidate(myRequestsProvider),
            builder: (p) => p != null
                ? _Content(pricelist: p)
                : const CzEmptyState(
                    icon: CzIcons.fileSpreadsheet,
                    title: 'Pricelist request not found',
                    body: 'The requested pricelist could not be found.',
                  ),
          ),
      ],
    );
  }
}

class _Content extends ConsumerWidget {
  const _Content({required this.pricelist});

  final PricelistRequest pricelist;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.cz;
    final c = t.color;
    final sent = pricelist.sentAt != null;

    return CzStack(
      gap: 12,
      children: [
        CzInline(
          gap: 7,
          children: [
            CzStatusChip(pricelist.status.json ?? 'Unknown', kind: CzStatusKind.pricelist),
            if (pricelist.forSelf) const CzBadge('Self', tone: CzBadgeTone.ok),
          ],
        ),
        if (sent) ...[
          CzButton(
            label: 'View / Share rate card (PDF)',
            icon: CzIcons.fileSpreadsheet,
            full: true,
            onPressed: () => sharePdf(
              context,
              name: pricelist.ref,
              page: () => ref.read(apiProvider).myDocuments.getMyPricelistDocument(id: pricelist.id),
            ),
          ),
          const CzCallout(
            'Centuary office has prepared and sent your rate card. Tap above to view or share the official PDF document.',
            icon: CzIcons.checkCircle2,
            tone: CzCalloutTone.success,
          ),
        ] else ...[
          const CzCallout(
            'Your rate card request is being processed by Centuary office. Once generated, the PDF rate card will be available here.',
            icon: CzIcons.clock,
            tone: CzCalloutTone.pending,
          ),
        ],
        CzCard(
          pad: 12,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const CzSectionTitle('Overview'),
              CzKeyValueRow(label: 'Reference', value: pricelist.ref),
              CzKeyValueRow(label: 'Date requested', value: fmtDate(pricelist.createdAt)),
              if (sent) CzKeyValueRow(label: 'Date sent', value: fmtDate(pricelist.sentAt!)),
              CzKeyValueRow(label: 'Raised by', value: pricelist.raisedBy),
              CzKeyValueRow(label: 'Requested for', value: pricelist.forSelf ? 'Self' : (pricelist.business ?? '—')),
              if (pricelist.customerId != null && pricelist.customerId!.isNotEmpty)
                CzKeyValueRow(label: 'Customer ID', value: pricelist.customerId!),
              if (pricelist.agentName != null && pricelist.agentName!.isNotEmpty)
                CzKeyValueRow(label: 'Sales agent', value: pricelist.agentName!, divider: false),
            ],
          ),
        ),
        CzCard(
          pad: 12,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const CzSectionTitle('Requested categories'),
              if (pricelist.categories.isEmpty)
                Text(
                  'All product categories',
                  style: czTextStyle(size: 13, weight: t.font.wSemi, color: c.text),
                )
              else
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [for (final cat in pricelist.categories) CzBadge(cat.name, tone: CzBadgeTone.mute)],
                ),
            ],
          ),
        ),
        if (pricelist.sentList case final sentList? when sentList.categories.isNotEmpty)
          CzCard(
            pad: 12,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const CzSectionTitle('Rate card'),
                const SizedBox(height: 2),
                for (final category in sentList.categories) ...[
                  Padding(
                    padding: const EdgeInsets.only(top: 8, bottom: 2),
                    child: Text(
                      category.name,
                      style: czTextStyle(size: 12.5, weight: t.font.wSemi, color: c.text),
                    ),
                  ),
                  for (final product in category.products)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 5),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(product.name, style: czTextStyle(size: 12.5, weight: 400, color: c.text)),
                                if (product.shortNo.isNotEmpty)
                                  Padding(
                                    padding: const EdgeInsets.only(top: 2),
                                    child: Text(
                                      product.shortNo,
                                      style: czTextStyle(size: 11, weight: 400, color: c.textMid),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              CzText(inr(product.price), size: 12.5, weight: 700, numeric: true),
                              Text('/ ${product.unit}', style: czTextStyle(size: 10.5, weight: 400, color: c.textMid)),
                            ],
                          ),
                        ],
                      ),
                    ),
                ],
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
                      inr(
                        sentList.categories
                            .expand((category) => category.products)
                            .fold<double>(0, (sum, product) => sum + product.price),
                      ),
                      size: 13,
                      weight: 700,
                      numeric: true,
                    ),
                  ],
                ),
              ],
            ),
          ),
        CzCard(
          pad: 12,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const CzSectionTitle('Party details'),
              if (pricelist.business != null && pricelist.business!.isNotEmpty)
                CzKeyValueRow(label: 'Party / Business', value: pricelist.business!),
              if (pricelist.contact != null && pricelist.contact!.isNotEmpty)
                CzKeyValueRow(label: 'Contact person', value: pricelist.contact!),
              if (pricelist.mobile != null && pricelist.mobile!.isNotEmpty)
                CzKeyValueRow(
                  label: 'Mobile',
                  value: pricelist.mobile!,
                  trailing: CzInline(
                    gap: 8,
                    children: [
                      Text(
                        pricelist.mobile!,
                        style: czTextStyle(size: 12.5, weight: t.font.wSemi, color: c.text),
                      ),
                      CzButton(
                        label: 'Call',
                        icon: CzIcons.phone,
                        size: CzButtonSize.sm,
                        variant: CzButtonVariant.outline,
                        onPressed: () => callNumber(context, pricelist.mobile!),
                      ),
                    ],
                  ),
                ),
              if (pricelist.city != null && pricelist.city!.isNotEmpty)
                CzKeyValueRow(label: 'City', value: pricelist.city!),
              if (pricelist.address != null && pricelist.address!.isNotEmpty)
                CzKeyValueRow(label: 'Address', value: pricelist.address!, divider: false),
            ],
          ),
        ),
        if (pricelist.notes.isNotEmpty)
          CzCard(
            pad: 12,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const CzSectionTitle('Remarks'),
                Text(pricelist.notes, style: czTextStyle(size: 12.5, weight: 400, color: c.textMid, height: 1.5)),
              ],
            ),
          ),
      ],
    );
  }
}
