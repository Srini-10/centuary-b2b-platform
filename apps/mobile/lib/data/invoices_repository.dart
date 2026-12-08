import 'package:cz_ui/cz_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';

import '../core/api/api.dart';
import '../core/api/generated/export.dart';

// Numbered GST invoices only, newest first: the party's own, or those of the agent's customers.
final myInvoicesProvider = FutureProvider.autoDispose<MyInvoices>(
  (ref) => ref.watch(apiProvider).myInvoices.listMyInvoices(),
);

final myInvoiceProvider = FutureProvider.autoDispose.family<MyInvoiceDetail, String>(
  (ref, id) => ref.watch(apiProvider).myInvoices.getMyInvoice(id: id),
);

typedef ProformaLookup = ({String id, String? slipId, String? proformaId});

final myProformasProvider = FutureProvider.autoDispose<ProformaPage>(
  (ref) => ref.watch(apiProvider).myInvoices.listMyProformas(limit: 500),
);

final myProformaProvider = FutureProvider.autoDispose.family<ProformaDetail, ProformaLookup>(
  (ref, key) => ref.watch(apiProvider).myInvoices.getMyProforma(
        id: key.id,
        slipId: key.slipId,
        proformaId: key.proformaId,
      ),
);

final myOutstandingProvider = FutureProvider.autoDispose<AgentOutstanding>(
  (ref) => ref.watch(apiProvider).myInvoices.getMyOutstanding(),
);

void refreshInvoices(void Function(ProviderOrFamily provider) invalidate) {
  invalidate(myInvoicesProvider);
  invalidate(myProformasProvider);
  invalidate(myOutstandingProvider);
  invalidate(myInvoiceProvider);
  invalidate(myProformaProvider);
}

List<MyInvoice> filterInvoices(
  List<MyInvoice> invoices, {
  String q = '',
  String customerId = '',
  PayStatus? payStatus,
  String from = '',
  String to = '',
}) {
  final query = q.trim().toLowerCase();
  return [
    for (final i in invoices)
      if ((query.isEmpty || '${i.number}${i.business}'.toLowerCase().contains(query)) &&
          (customerId.isEmpty || i.customerId == customerId) &&
          (payStatus == null || i.payStatus == payStatus) &&
          (from.isEmpty || istDate(i.date).compareTo(from) >= 0) &&
          (to.isEmpty || istDate(i.date).compareTo(to) <= 0))
        i,
  ];
}

List<ProformaRow> filterProformas(
  List<ProformaRow> proformas, {
  String q = '',
  String customerId = '',
  PayStatus? payStatus,
  String from = '',
  String to = '',
}) {
  final query = q.trim().toLowerCase();
  return [
    for (final p in proformas)
      if ((query.isEmpty ||
              '${p.tallyNumber ?? ''}${p.slipRef}${p.orderRef}${p.business}'.toLowerCase().contains(query)) &&
          (customerId.isEmpty || p.customerId == customerId) &&
          (payStatus == null || p.payStatus == payStatus) &&
          (from.isEmpty || istDate(p.date).compareTo(from) >= 0) &&
          (to.isEmpty || istDate(p.date).compareTo(to) <= 0))
        p,
  ];
}
