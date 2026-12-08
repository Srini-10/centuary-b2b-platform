import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/generated/export.dart';
import '../../../data/account_repository.dart';
import '../../shared/load_state.dart';

class AgentCustomerScreen extends ConsumerWidget {
  const AgentCustomerScreen({super.key, required this.id});

  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final customer = ref.watch(myCustomerProvider(id));
    final c = customer.value;
    return CzScreen(
      header: CzMobileHeader(
        title: c?.business ?? 'Customer',
        sub: c == null ? null : '${c.loginId} · ${c.city}',
        onBack: context.pop,
      ),
      onRefresh: () => ref.refresh(myCustomerProvider(id).future),
      children: [
        LoadState(
          value: customer,
          loading: const CzSkeletonDetail(items: 4),
          onRetry: () => ref.invalidate(myCustomerProvider(id)),
          builder: (c) => CzStack(
            gap: 12,
            children: [
              CzInline(
                gap: 7,
                children: [
                  CzBadge(
                    c.status == RecordStatus.active ? 'Active' : 'Inactive',
                    tone: c.status == RecordStatus.active ? CzBadgeTone.ok : CzBadgeTone.mute,
                  ),
                  if (c.latePayer) CzBadge('Late payer · ${c.lateInvoices} invoices', tone: CzBadgeTone.err),
                ],
              ),
              CzGrid(
                children: [
                  CzKpiCard(icon: CzIcons.clipboardList, label: 'Orders', value: '${c.orders}'),
                  CzKpiCard(icon: CzIcons.indianRupee, label: 'Outstanding', value: inr(c.outstanding)),
                ],
              ),
              CzCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const CzSectionTitle('Profile'),
                    CzKeyValueRow(label: 'Contact', value: c.contact),
                    CzKeyValueRow(label: 'Mobile', value: c.mobile),
                    CzKeyValueRow(label: 'GST no.', value: c.gstNo ?? '—'),
                    CzKeyValueRow(label: 'Address', value: c.address),
                    CzKeyValueRow(
                      label: 'Avg. payment days',
                      value: c.avgPaymentDays == null ? '—' : '${c.avgPaymentDays} days',
                      divider: false,
                    ),
                  ],
                ),
              ),
              CzRankedList(
                title: 'Top products by metres',
                empty: 'No purchases yet.',
                items: [for (final p in c.topProducts) CzRankedItem(p.name, '${groupIndian('${p.metres.round()}')} m')],
              ),
              CzListCard(
                title: 'Order history',
                children: c.orderHistory.isEmpty
                    ? const [CzEmptyState(icon: CzIcons.clipboardList, title: 'No orders yet')]
                    : [
                        for (final o in c.orderHistory)
                          CzListRow(
                            icon: o.numbered ? CzIcons.clipboardList : CzIcons.fileClock,
                            title: o.ref,
                            sub: fmtDate(o.placedAt),
                            trailing: Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              spacing: 3,
                              children: [
                                CzText(inr(o.value), size: 12, weight: 700, numeric: true),
                                CzStatusChip(o.status.json ?? 'Unknown', small: true),
                              ],
                            ),
                          ),
                      ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}
