import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../data/invoices_repository.dart';
import '../../shared/invoice_sheet.dart';
import '../../shared/load_state.dart';

enum _BookTab { tax, proforma }

class CustomerInvoicesScreen extends ConsumerStatefulWidget {
  const CustomerInvoicesScreen({super.key});

  @override
  ConsumerState<CustomerInvoicesScreen> createState() => _CustomerInvoicesScreenState();
}

class _CustomerInvoicesScreenState extends ConsumerState<CustomerInvoicesScreen> {
  _BookTab _tab = _BookTab.tax;

  @override
  Widget build(BuildContext context) {
    final invoices = ref.watch(myInvoicesProvider);
    final proformas = ref.watch(myProformasProvider);
    return CzScreen(
      header: CzMobileHeader(
        title: 'Invoices',
        sub: _tab == _BookTab.tax ? 'GST invoices from Centuary' : 'Proforma invoices on packed orders',
        onBack: () => context.go('/c/account'),
      ),
      toolbar: CzSegmentedControl<_BookTab>(
        expand: true,
        value: _tab,
        onChanged: (next) => setState(() => _tab = next),
        segments: const [
          CzSegment(_BookTab.tax, 'Tax Invoices'),
          CzSegment(_BookTab.proforma, 'Proforma'),
        ],
      ),
      toolbarPadding: CzInsets.page(context, top: 8, bottom: 8),
      onRefresh: () => _tab == _BookTab.tax
          ? ref.refresh(myInvoicesProvider.future)
          : ref.refresh(myProformasProvider.future),
      children: [
        if (_tab == _BookTab.tax)
          LoadState(
            value: invoices,
            loading: const CzSkeletonList(count: 5),
            onRetry: () => ref.invalidate(myInvoicesProvider),
            builder: (list) => list.items.isEmpty
                ? const CzEmptyState(
                    icon: CzIcons.receipt,
                    title: 'No invoices yet',
                    body: 'Invoices appear once orders are billed.',
                  )
                : CzCard(
                    pad: 6,
                    child: Column(
                      children: [
                        for (final i in list.items)
                          CzListRow(
                            icon: CzIcons.receipt,
                            title: i.number,
                            sub: '${fmtDate(i.date)} · Order ${i.orderRef}',
                            onTap: () => showInvoiceSheet(context, i, agent: false),
                            trailing: Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              spacing: 3,
                              children: [
                                CzText(inr(i.total), size: 12, weight: 700),
                                CzStatusChip(i.payStatus.json ?? 'Unknown', kind: CzStatusKind.pay, small: true),
                              ],
                            ),
                          ),
                      ],
                    ),
                  ),
          )
        else
          LoadState(
            value: proformas,
            loading: const CzSkeletonList(count: 5),
            onRetry: () => ref.invalidate(myProformasProvider),
            builder: (page) => page.items.isEmpty
                ? const CzEmptyState(
                    icon: CzIcons.fileText,
                    title: 'No proforma invoices yet',
                    body: 'Completed packing slips and Tally PROFORMA vouchers appear here.',
                  )
                : CzCard(
                    pad: 6,
                    child: Column(
                      children: [
                        for (final p in page.items)
                          CzListRow(
                            icon: CzIcons.fileText,
                            title: p.tallyNumber?.isNotEmpty == true ? p.tallyNumber! : p.slipRef,
                            sub:
                                '${fmtDate(p.date)} · Order ${p.orderRef} · ${p.packedMetres}/${p.orderedMetres} m',
                            onTap: () => showProformaSheet(context, p, agent: false),
                            trailing: Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              spacing: 3,
                              children: [
                                CzText(inr(p.total), size: 12, weight: 700),
                                CzStatusChip(p.payStatus.json ?? 'Unknown', kind: CzStatusKind.pay, small: true),
                              ],
                            ),
                          ),
                      ],
                    ),
                  ),
          ),
      ],
    );
  }
}
