import 'package:flutter/material.dart';

import '../components/cz_button.dart';
import '../components/cz_field.dart';
import '../components/cz_text_input.dart';
import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';
import 'cz_auth_shell.dart';

class CzLoginShell extends StatefulWidget {
  const CzLoginShell({
    super.key,
    required this.portal,
    required this.sub,
    required this.userLabel,
    required this.onSubmit,
    this.leading,
    this.helper,
    this.error,
    this.busy = false,
    this.now,
  });

  final String portal;
  final String sub;
  final String userLabel;
  final void Function(String user, String password) onSubmit;
  final Widget? leading;
  final String? helper;
  final String? error;
  final bool busy;
  final DateTime? now;

  @override
  State<CzLoginShell> createState() => _CzLoginShellState();
}

class _CzLoginShellState extends State<CzLoginShell> {
  final _user = TextEditingController();
  final _password = TextEditingController();
  String? _missingUser;
  String? _missingPassword;

  @override
  void dispose() {
    _user.dispose();
    _password.dispose();
    super.dispose();
  }

  void _submit() {
    final user = _user.text.trim();
    setState(() {
      _missingUser = user.isEmpty ? 'Enter your ${widget.userLabel.toLowerCase()}' : null;
      _missingPassword = _password.text.isEmpty ? 'Enter your password' : null;
    });
    if (_missingUser == null && _missingPassword == null && !widget.busy) widget.onSubmit(user, _password.text);
  }

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    return CzAuthShell(
      title: widget.portal,
      sub: widget.sub,
      now: widget.now,
      child: AutofillGroup(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 14,
          children: [
            ?widget.leading,
            CzField(
              label: widget.userLabel,
              error: _missingUser,
              child: CzTextInput(
                controller: _user,
                autofillHints: const [AutofillHints.username],
                textInputAction: TextInputAction.next,
              ),
            ),
            CzField(
              label: 'Password',
              error: _missingPassword ?? widget.error,
              child: CzTextInput(
                controller: _password,
                type: CzInputType.password,
                autofillHints: const [AutofillHints.password],
                textInputAction: TextInputAction.done,
                onSubmitted: (_) => _submit(),
              ),
            ),
            CzButton(
              label: 'Sign in',
              size: CzButtonSize.lg,
              full: true,
              iconRight: CzIcons.arrowRight,
              onPressed: widget.busy ? null : _submit,
            ),
            if (widget.helper case final helper?)
              Container(
                padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 12),
                decoration: BoxDecoration(
                  color: c.bgSubtle,
                  border: Border.all(color: c.border),
                  borderRadius: BorderRadius.circular(t.radius.input),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 8,
                  children: [
                    Padding(
                      padding: const EdgeInsets.only(top: 1),
                      child: CzIcon(CzIcons.info, size: 14, color: c.info),
                    ),
                    Expanded(
                      child: Text(helper, style: czTextStyle(size: 11.5, weight: 400, color: c.textMid, height: 1.5)),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}
