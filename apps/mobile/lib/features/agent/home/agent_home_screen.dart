import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/generated/export.dart';
import '../../../core/auth/session.dart';
import '../../../core/company/active_company.dart';
import '../../../data/account_repository.dart';
import '../../../data/orders_repository.dart';
import '../../shared/load_state.dart';

class AgentHomeScreen extends ConsumerWidget {
  const AgentHomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.cz;
    final home = ref.watch(agentHomeProvider);
    final profile = ref.watch(agentProfileProvider).value;
    return CzScreen(
      header: CzMobileHeader(
        logo: true,
        title: 'Centuary Agent',
        sub: profile == null ? null : '${profile.name} · ${profile.territory}',
        actions: [
          CzHeaderButton(
            icon: CzIcons.logOut,
            label: 'Sign out',
            onTap: () => ref.read(sessionProvider.notifier).signOut(),
          ),
        ],
      ),
      gap: t.space.gap,
      onRefresh: () => ref.refresh(agentHomeProvider.future),
      children: [
        const _CompanyCard(),
        CzButton(
          label: 'New order',
          icon: CzIcons.plus,
          iconRight: CzIcons.chevronRight,
          size: CzButtonSize.hero,
          full: true,
          onPressed: () => context.go('/a/products'),
        ),
        LoadState(
          value: home,
          loading: const CzSkeletonHome(),
          onRetry: () => ref.invalidate(agentHomeProvider),
          builder: (h) => CzStack(
            gap: t.space.gap,
            children: [
              CzGrid(
                gap: t.space.gap - 2,
                children: [
                  CzKpiCard(
                    icon: CzIcons.users,
                    label: 'My customers',
                    value: '${h.customers}',
                    sub: '${h.activeCustomers} active',
                    chevron: false,
                    onTap: () => context.go('/a/account'),
                  ),
                  CzKpiCard(
                    icon: CzIcons.clipboardList,
                    label: 'Orders this month',
                    value: '${h.ordersThisMonth}',
                    sub: 'Tap to view orders',
                    chevron: false,
                    onTap: () => context.go('/a/orders'),
                  ),
                  CzKpiCard(icon: CzIcons.trendingUp, label: 'Monthly sales', value: inrCompact(h.monthlySales)),
                  CzKpiCard(
                    icon: CzIcons.banknote,
                    label: 'Total receipts',
                    value: inrCompact(h.received),
                    sub: 'of ${inrCompact(h.billed)} billed',
                  ),
                ],
              ),
              CzCollectionsCard(
                amount: inr(h.pending),
                onTap: () => context.go('/a/account'),
                debtors: [
                  for (final d in h.debtors.take(4)) CzDebtor(d.business, inr(d.amount), latePayer: d.latePayer),
                ],
                footer:
                    '${inr(h.billed)} billed to ${h.parties} part${h.parties == 1 ? 'y' : 'ies'} · ${inr(h.received)} received · ${inr(h.pending)} to collect',
              ),
              CzTopList(
                title: 'Top customers',
                items: [
                  for (final c in h.topCustomers)
                    CzTopItem(c.business, '${c.orders} orders · ${c.city}', inrCompact(c.value)),
                ],
              ),
              CzCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const CzSectionTitle('Purchase trend'),
                    CzTrendChart(
                      points: [for (final p in h.trend) CzTrendPoint(p.month, p.value)],
                      height: 150,
                      area: true,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

// New in production (A11): the company the agent works in; every tab shows that company's catalogue, parties and orders.
class _CompanyCard extends ConsumerWidget {
  const _CompanyCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final companies = ref.watch(currentUserProvider)?.companies ?? const <CompanySummary>[];
    return CzCard(
      child: CzStack(
        gap: 8,
        children: [
          const CzSectionTitle('Company', flush: true),
          CzField(
            label: 'Working in',
            child: CzSelect<String>(
              value: ref.watch(activeCompanyProvider),
              title: 'Working in',
              enabled: companies.length > 1,
              options: [for (final company in companies) CzSegment(company.id, company.name)],
              onChanged: (id) => ref.read(activeCompanyProvider.notifier).select(id),
            ),
          ),
        ],
      ),
    );
  }
}
