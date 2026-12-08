import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';

import '../core/api/api.dart';
import '../core/api/generated/export.dart';

// A customer's own orders, or those of an agent's customers; newest first, filtered on the device.
final myOrdersProvider = FutureProvider.autoDispose<MyOrderPage>(
  (ref) => ref.watch(apiProvider).myOrders.listMyOrders(limit: 500),
);

final myOrderProvider = FutureProvider.autoDispose.family<OrderDetail, String>(
  (ref, id) => ref.watch(apiProvider).myOrders.getMyOrder(id: id),
);

final customerHomeProvider = FutureProvider.autoDispose<CustomerHome>(
  (ref) => ref.watch(apiProvider).account.getCustomerHome(),
);

final agentHomeProvider = FutureProvider.autoDispose<AgentHome>((ref) => ref.watch(apiProvider).account.getAgentHome());

List<MyOrder> filterOrders(List<MyOrder> orders, {OrderStatus? status, String q = ''}) {
  final query = q.trim().toLowerCase();
  return [
    for (final o in orders)
      if ((status == null || o.status == status) &&
          (query.isEmpty || '${o.ref}${o.business}'.toLowerCase().contains(query)))
        o,
  ];
}

// Orders touch every list and home figure, so a change refreshes them together.
void refreshOrders(void Function(ProviderOrFamily provider) invalidate) {
  invalidate(myOrdersProvider);
  invalidate(customerHomeProvider);
  invalidate(agentHomeProvider);
  invalidate(myOrderProvider);
}
