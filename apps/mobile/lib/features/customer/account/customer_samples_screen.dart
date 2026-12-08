import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../data/requests_repository.dart';
import '../../shared/requests_panel.dart';

class CustomerSamplesScreen extends ConsumerWidget {
  const CustomerSamplesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final requests = ref.watch(myRequestsProvider).value;
    String count(int n, String noun) => '$n $noun${n == 1 ? '' : 's'}';
    return CzScreen(
      header: CzMobileHeader(
        title: 'Samples & pricelist',
        sub: requests == null
            ? null
            : '${count(requests.samples.length, 'sample')} · ${count(requests.pricelists.length, 'pricelist request')}',
        onBack: () => context.go('/c/account'),
      ),
      onRefresh: () => ref.refresh(myRequestsProvider.future),
      children: const [RequestsPanel(agent: false)],
    );
  }
}
