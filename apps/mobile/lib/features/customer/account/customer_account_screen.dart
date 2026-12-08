import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/generated/export.dart';
import '../../../core/auth/session.dart';
import '../../../core/config/env.dart';
import '../../../core/settings/settings.dart';
import '../../../data/account_repository.dart';
import '../../shared/call.dart';
import '../../shared/load_state.dart';

class CustomerAccountScreen extends ConsumerWidget {
  const CustomerAccountScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(settingsProvider);
    final profile = ref.watch(customerProfileProvider);
    return CzScreen(
      header: CzMobileHeader(title: 'Account', sub: profile.value?.business ?? ref.watch(currentUserProvider)?.name),
      onRefresh: () => ref.refresh(customerProfileProvider.future),
      children: [
        LoadState(
          value: profile,
          loading: const CzSkeletonCard(lines: 4),
          onRetry: () => ref.invalidate(customerProfileProvider),
          builder: (p) => CzStack(
            gap: 12,
            children: [
              _ProfileCard(profile: p),
              if (p.agent case final agent?)
                _ContactCard(
                  title: 'Your sales agent',
                  name: agent.name,
                  sub: '${agent.territory} territory · ${agent.mobile}',
                  number: agent.mobile,
                )
              else
                const _ContactCard(
                  title: 'Your Centuary contact',
                  name: 'Centuary office',
                  sub: 'Erode · ${CzSeller.offMobile}',
                  number: '+91 ${CzSeller.offMobile}',
                ),
            ],
          ),
        ),
        CzCard(
          pad: 6,
          child: Column(
            children: [
              CzListRow(
                icon: CzIcons.flaskConical,
                title: 'Samples & pricelist',
                sub: 'Ask for a swatch or the rate card',
                chevron: true,
                onTap: () => context.go('/c/account/samples'),
              ),
              CzListRow(
                icon: CzIcons.receipt,
                title: 'Invoices',
                sub: 'Tax & proforma invoices',
                chevron: true,
                onTap: () => context.go('/c/account/invoices'),
              ),
              CzListRow(
                icon: CzIcons.indianRupee,
                title: 'Outstanding',
                sub: 'Balances & payment status',
                chevron: true,
                divider: false,
                onTap: () => context.go('/c/account/outstanding'),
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
            onTap: () => context.push('/c/account/password'),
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
        CzButton(
          label: 'Sign out',
          variant: CzButtonVariant.dangerGhost,
          icon: CzIcons.logOut,
          onPressed: () => ref.read(sessionProvider.notifier).signOut(),
        ),
      ],
    );
  }
}

class _ProfileCard extends StatelessWidget {
  const _ProfileCard({required this.profile});

  final CustomerProfile profile;

  @override
  Widget build(BuildContext context) {
    final p = profile;
    return CzCard(
      child: CzStack(
        gap: 8,
        children: [
          CzPersonRow(name: p.business, sub: '${p.loginId} · Member since ${fmtDate(p.memberSince)}'),
          CzStack(
            gap: 6,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  CzKeyValueRow(label: 'Contact', value: p.contact),
                  CzKeyValueRow(label: 'Mobile', value: p.mobile),
                  CzKeyValueRow(label: 'Email', value: p.email ?? '—'),
                  CzKeyValueRow(label: 'GST no.', value: p.gstNo ?? '—'),
                  CzKeyValueRow(label: 'Address', value: p.address, divider: false),
                ],
              ),
              CzText(
                p.agent == null
                    ? 'Profile details are managed by the Centuary office.'
                    : 'Profile details are managed by your agent.',
                size: 10.5,
                tone: CzTextTone.faint,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// The prototype's agent card; direct parties, who have no agent, reach the office instead.
class _ContactCard extends StatelessWidget {
  const _ContactCard({required this.title, required this.name, required this.sub, required this.number});

  final String title;
  final String name;
  final String sub;
  final String number;

  @override
  Widget build(BuildContext context) {
    return CzCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          CzSectionTitle(title),
          CzPersonRow(
            name: name,
            sub: sub,
            avatarSize: 42,
            titleSize: 13.5,
            trailing: CzButton(
              label: 'Call',
              size: CzButtonSize.sm,
              icon: CzIcons.phone,
              onPressed: () => callNumber(context, number),
            ),
          ),
        ],
      ),
    );
  }
}
