import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/company/active_company.dart';
import '../../data/cart_repository.dart';

class AgentShell extends ConsumerWidget {
  const AgentShell({super.key, required this.shell});

  final StatefulNavigationShell shell;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // A record opened in the other company closes, so every tab starts again from its list.
    ref.listen(activeCompanyProvider, (previous, next) {
      if (previous == null || previous == next) return;
      for (final branch in shell.route.branches) {
        branch.navigatorKey.currentState?.popUntil((route) => route.isFirst);
      }
    });
    final count = ref.watch(cartProvider).value?.lines.length ?? 0;
    return Scaffold(
      body: shell,
      bottomNavigationBar: CzTabBar(
        index: shell.currentIndex,
        onTap: (index) => shell.goBranch(index, initialLocation: true),
        tabs: [
          const CzTab(icon: CzIcons.home, label: 'Home'),
          const CzTab(icon: CzIcons.package, label: 'Products'),
          CzTab(icon: CzIcons.shoppingCart, label: 'Cart', badge: count),
          const CzTab(icon: CzIcons.clipboardList, label: 'Orders'),
          const CzTab(icon: CzIcons.userRound, label: 'Account'),
        ],
      ),
    );
  }
}
