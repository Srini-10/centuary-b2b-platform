import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/api_failure.dart';
import '../../core/api/generated/export.dart';
import '../../core/auth/session.dart';
import '../../core/settings/settings.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  late AppRole _role = ref.read(settingsProvider).role;
  bool _busy = false;
  String? _error;

  Future<void> _signIn(String loginId, String password) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await ref.read(sessionProvider.notifier).signIn(_role, loginId, password);
    } catch (error) {
      if (mounted) {
        setState(() {
          _busy = false;
          _error = ApiFailure.from(error).message;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final customer = _role == AppRole.customer;
    return CzLoginShell(
      portal: customer ? 'Centuary' : 'Centuary Agent',
      sub: customer ? 'B2B Ordering' : 'Field sales for Centuary agents',
      userLabel: customer ? 'Customer login ID' : 'Agent login ID',
      helper: customer ? 'Accounts are issued by your sales agent. Contact your agent for credentials.' : null,
      error: _error ?? (session is SignedOut ? session.notice : null),
      busy: _busy,
      now: ref.watch(clockProvider)(),
      onSubmit: _signIn,
      leading: CzSegmentedControl(
        expand: true,
        value: _role,
        onChanged: (role) => setState(() {
          _role = role;
          _error = null;
        }),
        segments: const [CzSegment(AppRole.customer, 'Customer'), CzSegment(AppRole.agent, 'Agent')],
      ),
    );
  }
}
