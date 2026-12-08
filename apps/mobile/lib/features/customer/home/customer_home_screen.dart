import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/generated/export.dart';
import '../../../core/auth/session.dart';
import '../../../core/domain/ordering.dart';
import '../../../data/account_repository.dart';
import '../../../data/cart_repository.dart';
import '../../../data/catalog_repository.dart';
import '../../../data/orders_repository.dart';
import '../../shared/load_state.dart';
import '../../shared/product_card.dart';

class CustomerHomeScreen extends ConsumerWidget {
  const CustomerHomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.cz;
    final home = ref.watch(customerHomeProvider);
    final profile = ref.watch(customerProfileProvider);
    final catalog = ref.watch(catalogProvider);
    final offers = ref.watch(cartProvider).value?.offers ?? const <ProformaOffer>[];
    final bestOffer = offers.isEmpty ? null : offers.reduce((a, b) => a.pct >= b.pct ? a : b);
    return CzScreen(
      header: CzMobileHeader(
        logo: true,
        title: 'Centuary',
        sub: 'B2B Ordering',
        actions: [
          CzHeaderButton(
            icon: CzIcons.logOut,
            label: 'Sign out',
            onTap: () => ref.read(sessionProvider.notifier).signOut(),
          ),
        ],
      ),
      gap: t.space.gap,
      onRefresh: () => Future.wait([ref.refresh(customerHomeProvider.future), ref.refresh(catalogProvider.future)]),
      children: [
        if (profile.value case final profile?)
          CzText(
            'Namaste, ${profile.contact.split(' ').first}',
            size: t.typography.h2.size,
            weight: t.typography.h2.weight,
            height: 1.3,
          ),
        CzButton(
          label: 'New order',
          icon: CzIcons.plus,
          iconRight: CzIcons.chevronRight,
          size: CzButtonSize.hero,
          full: true,
          onPressed: () => context.go('/c/products'),
        ),
        if (t.misc.banner)
          CzPromoBanner(
            eyebrow: 'COMPANY OFFERS',
            title: bestOffer != null
                ? 'Save up to ${qtyText(bestOffer.pct)}% on orders from ${inr(bestOffer.minAmount)}'
                : 'Active offers apply automatically in your cart',
            body: 'Eligible company & proforma offers appear in your cart.',
          ),
        LoadState(
          value: home,
          loading: const CzSkeletonHome(),
          onRetry: () => ref.invalidate(customerHomeProvider),
          builder: (h) => CzGrid(
            gap: t.space.gap - 2,
            children: [
              CzKpiCard(
                icon: CzIcons.package,
                label: 'Active orders',
                value: '${h.activeOrders}',
                sub: 'Tap to track',
                chevron: false,
                onTap: () => context.go('/c/orders'),
              ),
              CzKpiCard(
                icon: CzIcons.indianRupee,
                label: 'Outstanding due',
                value: inr(h.outstanding),
                sub: 'Tap for details',
                chevron: false,
                onTap: () => context.go('/c/account/outstanding'),
              ),
            ],
          ),
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            CzSectionTitle(
              'Latest products',
              right: CzLinkButton(label: 'All products', onTap: () => context.go('/c/products')),
            ),
            if (catalog.value case final catalog?)
              CzCarousel(
                itemWidth: 168,
                children: [
                  for (final p in catalog.products.take(6))
                    CustomerProductCard(product: p, onOpen: () => context.go('/c/products/${p.id}')),
                ],
              ),
          ],
        ),
        if (home.value case final h?)
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const CzSectionTitle('Recent orders'),
              CzCard(
                pad: 6,
                child: Column(
                  children: [
                    for (final o in h.recentOrders)
                      CzOrderRow(
                        icon: CzIcons.shoppingCart,
                        title: o.ref,
                        sub: fmtDate(o.placedAt),
                        value: inr(o.value),
                        status: o.status.json ?? 'Unknown',
                        onTap: () => context.go('/c/orders/${o.id}'),
                      ),
                  ],
                ),
              ),
            ],
          ),
      ],
    );
  }
}
