import 'dart:math' as math;

import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/generated/export.dart';
import '../../../data/invoices_repository.dart';
import '../../shared/invoice_reminder.dart';
import '../../shared/load_state.dart';

class CustomerOutstandingScreen extends ConsumerWidget {
  const CustomerOutstandingScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final invoices = ref.watch(myInvoicesProvider);
    return CzScreen(
      header: CzMobileHeader(
        title: 'Outstanding',
        sub: 'Balances against your invoices',
        onBack: () => context.go('/c/account'),
      ),
      onRefresh: () => ref.refresh(myInvoicesProvider.future),
      children: [
        LoadState(
          value: invoices,
          loading: const CzSkeletonDetail(items: 4),
          onRetry: () => ref.invalidate(myInvoicesProvider),
          builder: (list) {
            final items = list.items;
            num balance(MyInvoice i) => math.max(0, i.total - i.paid);
            return CzStack(
              gap: 12,
              children: [
                CzGrid(
                  children: [
                    CzKpiCard(
                      icon: CzIcons.receipt,
                      label: 'Total billed',
                      value: inr(items.fold<num>(0, (sum, i) => sum + i.total)),
                    ),
                    CzKpiCard(
                      icon: CzIcons.banknote,
                      label: 'Paid amount',
                      value: inr(items.fold<num>(0, (sum, i) => sum + i.paid)),
                    ),
                  ],
                ),
                CzBalanceCard(
                  label: 'Outstanding amount',
                  amount: inr(items.fold<num>(0, (sum, i) => sum + balance(i))),
                ),
                CzListCard(
                  title: 'Invoice-wise status',
                  children: [
                    for (final i in items)
                      CzListRow(
                        icon: CzIcons.receipt,
                        title: i.number,
                        sub: 'Balance ${inr(balance(i))}',
                        trailing: Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          spacing: 4,
                          children: [
                            CzStatusChip(i.payStatus.json ?? 'Unknown', kind: CzStatusKind.pay, small: true),
                            if (i.reminder case final reminder?) InvoiceReminder(reminder),
                          ],
                        ),
                      ),
                  ],
                ),
                CzCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const CzSectionTitle('How to pay'),
                      const CzText(
                        'Payments are settled outside the app and verified by Centuary accounts. Accepted methods:',
                        size: 12,
                        tone: CzTextTone.mid,
                        height: 1.6,
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          for (final m in PayMethod.values)
                            if (m.json case final label?) CzBadge(label, tone: CzBadgeTone.mute, large: true),
                        ],
                      ),
                      const SizedBox(height: 10),
                      const CzText(
                        'Quote your invoice number in the payment reference. Your agent can help with bank details.',
                        size: 11,
                        tone: CzTextTone.soft,
                        height: 1.5,
                      ),
                    ],
                  ),
                ),
              ],
            );
          },
        ),
      ],
    );
  }
}
