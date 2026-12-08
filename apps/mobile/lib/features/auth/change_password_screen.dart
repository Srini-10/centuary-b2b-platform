import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/api/api_failure.dart';
import '../../core/auth/session.dart';

// Forced after a temporary password (full-screen, sign-out only); otherwise opened from Account with a way back.
class ChangePasswordScreen extends ConsumerStatefulWidget {
  const ChangePasswordScreen({super.key, this.forced = true});

  final bool forced;

  @override
  ConsumerState<ChangePasswordScreen> createState() => _ChangePasswordScreenState();
}

class _ChangePasswordScreenState extends ConsumerState<ChangePasswordScreen> {
  final _current = TextEditingController();
  final _next = TextEditingController();
  final _confirm = TextEditingController();
  Map<String, String> _errors = const {};
  bool _busy = false;

  @override
  void dispose() {
    _current.dispose();
    _next.dispose();
    _confirm.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_next.text != _confirm.text) return setState(() => _errors = const {'confirm': 'Passwords do not match'});
    setState(() {
      _busy = true;
      _errors = const {};
    });
    try {
      await ref.read(sessionProvider.notifier).changePassword(_current.text, _next.text);
      if (!widget.forced && mounted) {
        showCzToast(context, 'Password changed');
        context.pop();
      }
    } catch (error) {
      final failure = ApiFailure.from(error);
      if (mounted) {
        setState(() {
          _busy = false;
          _errors = {...failure.fieldErrors, 'form': failure.message};
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final fieldError = _errors.containsKey('currentPassword') || _errors.containsKey('newPassword');
    final form = AutofillGroup(
      child: CzStack(
        gap: 14,
        children: [
          CzField(
            label: 'Current password',
            error: _errors['currentPassword'],
            child: CzTextInput(
              controller: _current,
              type: CzInputType.password,
              autofillHints: const [AutofillHints.password],
              textInputAction: TextInputAction.next,
            ),
          ),
          CzField(
            label: 'New password',
            hint: 'At least 8 characters with a letter and a number',
            error: _errors['newPassword'],
            child: CzTextInput(
              controller: _next,
              type: CzInputType.password,
              autofillHints: const [AutofillHints.newPassword],
              textInputAction: TextInputAction.next,
            ),
          ),
          CzField(
            label: 'Confirm new password',
            error: _errors['confirm'] ?? (fieldError ? null : _errors['form']),
            child: CzTextInput(
              controller: _confirm,
              type: CzInputType.password,
              autofillHints: const [AutofillHints.newPassword],
              textInputAction: TextInputAction.done,
              onSubmitted: (_) => _save(),
            ),
          ),
          CzButton(
            label: 'Update password',
            size: CzButtonSize.lg,
            full: true,
            iconRight: CzIcons.arrowRight,
            onPressed: _busy ? null : _save,
          ),
          if (widget.forced)
            CzButton(
              label: 'Sign out',
              variant: CzButtonVariant.ghost,
              full: true,
              onPressed: () => ref.read(sessionProvider.notifier).signOut(),
            ),
        ],
      ),
    );
    if (!widget.forced) {
      return CzScreen(
        header: CzMobileHeader(
          title: 'Change password',
          sub: 'Choose a new password for your account',
          onBack: context.pop,
        ),
        children: [CzCard(roomy: true, child: form)],
      );
    }
    return CzAuthShell(title: 'Change password', sub: 'Set a new password to continue', child: form);
  }
}
