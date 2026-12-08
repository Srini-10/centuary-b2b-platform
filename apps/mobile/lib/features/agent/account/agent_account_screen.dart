import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/generated/export.dart';
import '../../../core/auth/session.dart';
import '../../../core/config/env.dart';
import '../../../core/settings/settings.dart';
import '../../../data/account_repository.dart';
import '../../../data/invoices_repository.dart';
import '../../../data/requests_repository.dart';
import '../../shared/invoice_reminder.dart';
import '../../shared/invoice_sheet.dart';
import '../../shared/load_state.dart';
import '../../shared/requests_panel.dart';

enum _Tab { customers, samples, invoices, outstanding, profile }
enum _InvoiceBookTab { tax, proforma }

class AgentAccountScreen extends ConsumerStatefulWidget {
  const AgentAccountScreen({super.key, this.tab});

  final String? tab;

  @override
  ConsumerState<AgentAccountScreen> createState() => _AgentAccountScreenState();
}

class _AgentAccountScreenState extends ConsumerState<AgentAccountScreen> {
  // Kept while the tab lives, so a visit to a customer keeps the invoice filters.
  final _search = TextEditingController();
  String _customer = '';
  String _payStatus = '';
  String _from = '';
  String _to = '';
  _InvoiceBookTab _invoiceBook = _InvoiceBookTab.tax;

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  void _resetInvoices() => setState(() {
    _search.clear();
    _customer = '';
    _payStatus = '';
    _from = '';
    _to = '';
  });

  @override
  Widget build(BuildContext context) {
    final tab = _Tab.values.asNameMap()[widget.tab] ?? _Tab.customers;
    final profile = ref.watch(agentProfileProvider);
    final customers = ref.watch(myCustomersProvider);
    final user = ref.watch(currentUserProvider);
    return CzScreen(
      header: CzMobileHeader(
        logo: true,
        title: 'Account',
        sub: profile.hasValue ? '${profile.requireValue.name} · ${profile.requireValue.territory}' : user?.name,
        actions: [
          CzHeaderButton(
            icon: CzIcons.logOut,
            label: 'Sign out',
            onTap: () => ref.read(sessionProvider.notifier).signOut(),
          ),
        ],
      ),
      toolbar: CzStack(
        gap: 10,
        children: [
          CzSegmentedControl(
            scroll: true,
            segments: const [
              CzSegment(_Tab.customers, 'Customers'),
              CzSegment(_Tab.samples, 'Samples'),
              CzSegment(_Tab.invoices, 'Invoices'),
              CzSegment(_Tab.outstanding, 'Outstanding'),
              CzSegment(_Tab.profile, 'Profile'),
            ],
            value: tab,
            onChanged: (next) {
              _search.clear();
              context.go('/a/account?tab=${next.name}');
            },
          ),
          if (tab == _Tab.customers || tab == _Tab.invoices)
            CzSearchBar(
              controller: _search,
              placeholder: tab == _Tab.customers ? 'Search customers' : 'Search invoices',
              onChanged: (_) => setState(() {}),
            ),
        ],
      ),
      gap: tab == _Tab.customers ? 11 : 12,
      onRefresh: () => switch (tab) {
        _Tab.customers => ref.refresh(myCustomersProvider.future),
        _Tab.samples => ref.refresh(myRequestsProvider.future),
        _Tab.invoices => _invoiceBook == _InvoiceBookTab.tax
            ? ref.refresh(myInvoicesProvider.future)
            : ref.refresh(myProformasProvider.future),
        _Tab.outstanding => ref.refresh(myOutstandingProvider.future),
        _Tab.profile => Future.wait([
          ref.refresh(agentProfileProvider.future),
          ref.refresh(myCustomersProvider.future),
        ]),
      },
      children: switch (tab) {
        _Tab.customers => _customers(customers),
        _Tab.samples => const [RequestsPanel(agent: true)],
        _Tab.invoices => _invoices(customers),
        _Tab.outstanding => _outstanding(),
        _Tab.profile => _profile(profile, customers),
      },
    );
  }

  List<Widget> _customers(AsyncValue<AgentCustomerList> customers) => [
    const CzCallout(
      'New customer logins are created by Centuary admin. Ask the office to onboard a party.',
      icon: CzIcons.info,
      compact: true,
    ),
    LoadState(
      value: customers,
      loading: const CzSkeletonList(count: 5),
      onRetry: () => ref.invalidate(myCustomersProvider),
      builder: (list) {
        final q = _search.text.trim().toLowerCase();
        final rows = list.items.where((c) => '${c.business}${c.contact}${c.city}'.toLowerCase().contains(q)).toList();
        if (rows.isEmpty) {
          return CzEmptyState(
            icon: CzIcons.users,
            title: 'No customers match',
            body: 'Try a different search.',
            action: CzButton(
              label: 'Clear search',
              size: CzButtonSize.sm,
              variant: CzButtonVariant.outline,
              onPressed: () => setState(_search.clear),
            ),
          );
        }
        return CzCard(
          pad: 6,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (final c in rows)
                CzListRow(
                  leading: CzAvatar(c.business),
                  title: c.business,
                  sub: c.city + (c.status == RecordStatus.inactive ? ' · Inactive' : ''),
                  onTap: () => context.push('/a/account/customers/${c.id}'),
                  trailing: CzInline(
                    gap: 6,
                    children: [
                      if (c.outstanding > 0)
                        CzText(inr(c.outstanding), size: 11.5, weight: 700, tone: CzTextTone.primary, numeric: true),
                      const CzIcon(CzIcons.chevronRight, size: 15, tone: CzIconTone.faint),
                    ],
                  ),
                ),
            ],
          ),
        );
      },
    ),
  ];

  List<Widget> _invoices(AsyncValue<AgentCustomerList> customers) {
    final invoices = ref.watch(myInvoicesProvider);
    final proformas = ref.watch(myProformasProvider);
    final active =
        (_search.text.trim().isEmpty ? 0 : 1) +
        (_customer.isEmpty ? 0 : 1) +
        (_payStatus.isEmpty ? 0 : 1) +
        (_from.isEmpty && _to.isEmpty ? 0 : 1);
    return [
      CzSegmentedControl<_InvoiceBookTab>(
        expand: true,
        value: _invoiceBook,
        onChanged: (next) => setState(() => _invoiceBook = next),
        segments: const [
          CzSegment(_InvoiceBookTab.tax, 'Tax Invoices'),
          CzSegment(_InvoiceBookTab.proforma, 'Proforma'),
        ],
      ),
      CzStack(
        gap: 9,
        children: [
          Row(
            spacing: 8,
            children: [
              Expanded(
                child: CzSelect<String>(
                  value: _customer,
                  title: 'Customer',
                  options: [
                    const CzSegment('', 'All customers'),
                    for (final c in customers.value?.items ?? const <AgentCustomer>[]) CzSegment(c.id, c.business),
                  ],
                  onChanged: (next) => setState(() => _customer = next),
                ),
              ),
              Expanded(
                child: CzSelect<String>(
                  value: _payStatus,
                  title: 'Payment status',
                  options: [
                    const CzSegment('', 'Any status'),
                    for (final s in PayStatus.values)
                      if (s.json case final status?) CzSegment(status, status),
                  ],
                  onChanged: (next) => setState(() => _payStatus = next),
                ),
              ),
            ],
          ),
          CzDateRange(
            compact: true,
            from: _from,
            to: _to,
            onChanged: (from, to) => setState(() {
              _from = from;
              _to = to;
            }),
          ),
          if (active > 0)
            CzInline(
              gap: 8,
              children: [
                CzBadge('$active filter${active > 1 ? 's' : ''} on'),
                CzButton(
                  label: 'Reset',
                  size: CzButtonSize.sm,
                  variant: CzButtonVariant.ghost,
                  icon: CzIcons.rotateCcw,
                  onPressed: _resetInvoices,
                ),
              ],
            ),
        ],
      ),
      if (_invoiceBook == _InvoiceBookTab.tax)
        LoadState(
          value: invoices,
          loading: const CzSkeletonList(count: 5),
          onRetry: () => ref.invalidate(myInvoicesProvider),
          builder: (list) {
            final rows = filterInvoices(
              list.items,
              q: _search.text,
              customerId: _customer,
              payStatus: _payStatus.isEmpty ? null : PayStatus.fromJson(_payStatus),
              from: _from,
              to: _to,
            );
            if (rows.isEmpty) {
              return CzEmptyState(
                icon: CzIcons.receiptIndianRupee,
                title: 'No invoices match',
                body: 'Try another customer, status or date range.',
                action: CzButton(
                  label: 'Clear filters',
                  size: CzButtonSize.sm,
                  variant: CzButtonVariant.outline,
                  onPressed: _resetInvoices,
                ),
              );
            }
            return CzCard(
              pad: 6,
              child: Column(
                children: [
                  for (final i in rows)
                    CzListRow(
                      icon: CzIcons.receiptIndianRupee,
                      title: i.number,
                      sub: '${i.business} · ${fmtDate(i.date)}',
                      onTap: () => showInvoiceSheet(context, i, agent: true),
                      trailing: Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        spacing: 3,
                        children: [
                          CzText(inr(i.total), size: 12.5, weight: 700, numeric: true),
                          CzStatusChip(i.payStatus.json ?? 'Unknown', kind: CzStatusKind.pay, small: true),
                        ],
                      ),
                    ),
                ],
              ),
            );
          },
        )
      else
        LoadState(
          value: proformas,
          loading: const CzSkeletonList(count: 5),
          onRetry: () => ref.invalidate(myProformasProvider),
          builder: (page) {
            final rows = filterProformas(
              page.items,
              q: _search.text,
              customerId: _customer,
              payStatus: _payStatus.isEmpty ? null : PayStatus.fromJson(_payStatus),
              from: _from,
              to: _to,
            );
            if (rows.isEmpty) {
              return CzEmptyState(
                icon: CzIcons.fileText,
                title: 'No proforma invoices match',
                body: 'Try another customer, status or date range.',
                action: CzButton(
                  label: 'Clear filters',
                  size: CzButtonSize.sm,
                  variant: CzButtonVariant.outline,
                  onPressed: _resetInvoices,
                ),
              );
            }
            return CzCard(
              pad: 6,
              child: Column(
                children: [
                  for (final p in rows)
                    CzListRow(
                      icon: CzIcons.fileText,
                      title: p.tallyNumber?.isNotEmpty == true ? p.tallyNumber! : p.slipRef,
                      sub: '${p.business} · ${p.orderRef} · ${p.packedMetres}/${p.orderedMetres} m',
                      onTap: () => showProformaSheet(context, p, agent: true),
                      trailing: Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        spacing: 3,
                        children: [
                          CzText(inr(p.total), size: 12.5, weight: 700, numeric: true),
                          CzStatusChip(p.payStatus.json ?? 'Unknown', kind: CzStatusKind.pay, small: true),
                        ],
                      ),
                    ),
                ],
              ),
            );
          },
        ),
    ];
  }

  List<Widget> _outstanding() => [
    LoadState(
      value: ref.watch(myOutstandingProvider),
      loading: const CzSkeletonDetail(items: 4),
      onRetry: () => ref.invalidate(myOutstandingProvider),
      builder: (book) => CzStack(
        gap: 12,
        children: [
          CzGrid(
            children: [
              CzKpiCard(icon: CzIcons.indianRupee, label: 'Outstanding', value: inr(book.outstanding)),
              CzKpiCard(icon: CzIcons.banknote, label: 'Receipts', value: inrCompact(book.receipts)),
              CzKpiCard(
                icon: CzIcons.calendarClock,
                label: 'Avg. outstanding days',
                value: book.avgDays == null ? '—' : '${book.avgDays} days',
                sub: 'Credit period ${book.creditDays} days',
              ),
              CzKpiCard(
                icon: CzIcons.alertTriangle,
                label: 'Late payers',
                value: '${book.latePayers}',
                sub: '3+ late invoices',
              ),
            ],
          ),
          if (book.customers.isEmpty)
            const CzEmptyState(
              icon: CzIcons.checkCircle2,
              title: 'Nothing outstanding',
              body: 'All your customers are settled.',
            )
          else
            CzCard(
              pad: 6,
              child: Column(
                children: [
                  for (final c in book.customers)
                    CzListRow(
                      leading: CzAvatar(c.business),
                      title: c.business,
                      sub: '${c.openInvoices} open invoice${c.openInvoices > 1 ? 's' : ''}',
                      onTap: () => context.push('/a/account/customers/${c.id}'),
                      trailing: Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        spacing: 3,
                        children: [
                          CzText(inr(c.amount), size: 12.5, weight: 700, numeric: true),
                          if (c.avgDays case final days?) CzText('avg $days days', size: 10, tone: CzTextTone.soft),
                          if (c.reminder case final reminder?) InvoiceReminder(reminder),
                        ],
                      ),
                    ),
                ],
              ),
            ),
        ],
      ),
    ),
  ];

  List<Widget> _profile(AsyncValue<AgentProfile> profile, AsyncValue<AgentCustomerList> customers) {
    final settings = ref.watch(settingsProvider);
    return [
      LoadState(
        value: profile,
        loading: const CzSkeletonCard(lines: 4),
        onRetry: () => ref.invalidate(agentProfileProvider),
        builder: (a) => CzStack(
          gap: 12,
          children: [
            CzCard(
              child: CzPersonRow(name: a.name, sub: '${a.loginId} · ${a.territory}', avatarSize: 48),
            ),
            CzCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const CzSectionTitle('Agency details'),
                  CzKeyValueRow(label: 'Agency name', value: a.agency),
                  CzKeyValueRow(label: 'GST / PAN', value: a.gstPan),
                  CzKeyValueRow(label: 'Mobile', value: a.mobile),
                  CzKeyValueRow(label: 'Territory', value: a.territory),
                  CzKeyValueRow(label: 'Agency address', value: a.address),
                  CzKeyValueRow(label: 'Customers', value: '${customers.value?.items.length ?? '—'}', divider: false),
                ],
              ),
            ),
          ],
        ),
      ),
      CzCard(
        pad: 6,
        child: CzListRow(
          icon: CzIcons.keyRound,
          title: 'Change password',
          sub: 'Update the password you sign in with',
          chevron: true,
          divider: false,
          onTap: () => context.push('/a/account/password'),
        ),
      ),
      CzCard(
        child: CzThemeSwitcher(
          theme: settings.theme,
          mode: settings.mode,
          onTheme: ref.read(settingsProvider.notifier).setTheme,
          onMode: ref.read(settingsProvider.notifier).setMode,
        ),
      ),
      if (Env.isDev)
        CzCard(
          pad: 6,
          child: CzListRow(
            icon: CzIcons.layoutDashboard,
            title: 'Design system',
            sub: 'cz_ui catalogue · dev builds only',
            chevron: true,
            divider: false,
            onTap: () => context.push('/dev/design-system'),
          ),
        ),
    ];
  }
}
