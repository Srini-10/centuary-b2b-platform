import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/domain/ordering.dart';
import '../../data/cart_repository.dart';

class CustomerShell extends ConsumerWidget {
  const CustomerShell({super.key, required this.shell, required this.location});

  final StatefulNavigationShell shell;
  final String location;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cart = ref.watch(cartProvider).value;
    final count = cart?.lines.length ?? 0;
    // Modern's floating cart bar shows while the cart has items, except on the cart and on a product.
    final floating =
        context.cz.key == CzThemeKey.modern &&
        count > 0 &&
        shell.currentIndex != 2 &&
        !location.startsWith('/c/products/');
    return Scaffold(
      body: floating
          ? Stack(
              children: [
                Positioned.fill(child: shell),
                Positioned(
                  left: 14,
                  right: 14,
                  bottom: 3,
                  child: CzFloatingCartBar(
                    summary: '$count item${count > 1 ? 's' : ''} · ${inr(cartTotals(cart!).total)}',
                    onTap: () => shell.goBranch(2, initialLocation: true),
                  ),
                ),
              ],
            )
          : shell,
      bottomNavigationBar: CzTabBar(
        index: shell.currentIndex,
        onTap: (index) => shell.goBranch(index, initialLocation: true),
        tabs: [
          const CzTab(icon: CzIcons.home, label: 'Home'),
          const CzTab(icon: CzIcons.package, label: 'Products'),
          CzTab(icon: CzIcons.shoppingCart, label: 'Cart', badge: count),
          const CzTab(icon: CzIcons.fileText, label: 'Orders'),
          const CzTab(icon: CzIcons.circleUserRound, label: 'Account'),
        ],
      ),
    );
  }
}
