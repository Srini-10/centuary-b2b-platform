import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/api/api.dart';
import '../core/api/generated/export.dart';

// Each signed-in user reads only their own record; the API scopes every call to the token's party.
final customerProfileProvider = FutureProvider.autoDispose<CustomerProfile>(
  (ref) => ref.watch(apiProvider).account.getCustomerProfile(),
);

final agentProfileProvider = FutureProvider.autoDispose<AgentProfile>(
  (ref) => ref.watch(apiProvider).account.getAgentProfile(),
);

final myCustomersProvider = FutureProvider.autoDispose<AgentCustomerList>(
  (ref) => ref.watch(apiProvider).account.listMyCustomers(),
);

final myCustomerProvider = FutureProvider.autoDispose.family<AgentCustomerDetail, String>(
  (ref, id) => ref.watch(apiProvider).account.getMyCustomer(id: id),
);
