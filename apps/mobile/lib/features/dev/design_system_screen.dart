import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/domain/order_flow.dart';
import '../../core/settings/settings.dart';

// Dev builds only: the cz_ui catalogue, with the appearance switch to compare themes.
class DesignSystemScreen extends ConsumerWidget {
  const DesignSystemScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(settingsProvider);
    return Scaffold(
      body: CzDesignSystem(
        orderLifecycle: {...orderFlow, ...proformaFlow, ...orderBranches}.toList(),
        orderBranches: orderBranches,
        onBack: () => context.pop(),
        appearance: CzThemeSwitcher(
          theme: settings.theme,
          mode: settings.mode,
          onTheme: ref.read(settingsProvider.notifier).setTheme,
          onMode: ref.read(settingsProvider.notifier).setMode,
        ),
      ),
    );
  }
}
