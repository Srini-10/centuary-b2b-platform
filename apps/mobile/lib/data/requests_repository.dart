import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';

import '../core/api/api.dart';
import '../core/api/generated/export.dart';

// Sample and pricelist requests the user raised, or that an agent's customers raised; newest first.
final myRequestsProvider = FutureProvider.autoDispose<MyRequests>(
  (ref) => ref.watch(apiProvider).myRequests.getMyRequests(),
);

// Look up a specific sample request by id or ref from the cached or fetched requests.
final sampleRequestProvider = FutureProvider.autoDispose.family<SampleRequest?, String>((ref, id) async {
  final requests = await ref.watch(myRequestsProvider.future);
  for (final s in requests.samples) {
    if (s.id == id || s.ref == id) return s;
  }
  return null;
});

// Look up a specific pricelist request by id or ref from the cached or fetched requests.
final pricelistRequestProvider = FutureProvider.autoDispose.family<PricelistRequest?, String>((ref, id) async {
  final requests = await ref.watch(myRequestsProvider.future);
  for (final p in requests.pricelists) {
    if (p.id == id || p.ref == id) return p;
  }
  return null;
});

// Invalidate requests list and detail providers together
void refreshRequests(void Function(ProviderOrFamily provider) invalidate) {
  invalidate(myRequestsProvider);
  invalidate(sampleRequestProvider);
  invalidate(pricelistRequestProvider);
}
