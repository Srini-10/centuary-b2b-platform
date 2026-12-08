import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/account_repository.dart';
import '../../data/catalog_repository.dart';
import '../../data/invoices_repository.dart';
import '../../data/orders_repository.dart';
import '../../data/requests_repository.dart';
import '../api/generated/export.dart';
import '../auth/session.dart';

/// Periodic interval for stale-while-revalidate data refresh when foregrounded.
const Duration _kForegroundSyncInterval = Duration(seconds: 60);

/// Minimum time elapsed before background resume triggers a re-fetch.
const Duration _kResumeSyncThreshold = Duration(seconds: 30);

/// Refreshes all active live server data providers.
void syncActiveData(WidgetRef ref) {
  final session = ref.read(sessionProvider);
  if (session is! SignedIn) return;

  refreshOrders(ref.invalidate);
  refreshRequests(ref.invalidate);
  refreshInvoices(ref.invalidate);
  ref.invalidate(catalogProvider);

  if (session.user.role == Role.agent) {
    ref.invalidate(myCustomersProvider);
    ref.invalidate(agentProfileProvider);
  } else {
    ref.invalidate(customerProfileProvider);
  }
}

/// A wrapper widget that manages application lifecycle auto-refresh
/// and periodic foreground synchronization so all screens stay up to date.
class AppSyncScope extends ConsumerStatefulWidget {
  const AppSyncScope({super.key, required this.child});

  final Widget child;

  @override
  ConsumerState<AppSyncScope> createState() => _AppSyncScopeState();
}

class _AppSyncScopeState extends ConsumerState<AppSyncScope> {
  late final AppLifecycleListener _lifecycleListener;
  Timer? _timer;
  DateTime _lastSync = DateTime.now();

  @override
  void initState() {
    super.initState();
    _lifecycleListener = AppLifecycleListener(
      onResume: _handleResume,
      onPause: _handlePause,
      onDetach: _handleDetach,
    );
    _startForegroundTimer();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _lifecycleListener.dispose();
    super.dispose();
  }

  void _handleResume() {
    final now = DateTime.now();
    if (now.difference(_lastSync) >= _kResumeSyncThreshold) {
      _lastSync = now;
      syncActiveData(ref);
    }
    _startForegroundTimer();
  }

  void _handlePause() {
    _timer?.cancel();
    _timer = null;
  }

  void _handleDetach() {
    _timer?.cancel();
    _timer = null;
  }

  void _startForegroundTimer() {
    _timer?.cancel();
    _timer = Timer.periodic(_kForegroundSyncInterval, (_) {
      _lastSync = DateTime.now();
      syncActiveData(ref);
    });
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
