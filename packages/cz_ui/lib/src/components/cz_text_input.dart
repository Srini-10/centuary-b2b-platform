import 'package:flutter/material.dart';

import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../theme/cz_theme.dart';
import 'cz_field.dart';

enum CzInputType { text, password, email, phone, number }

class CzTextInput extends StatefulWidget {
  const CzTextInput({
    super.key,
    this.controller,
    this.onChanged,
    this.onSubmitted,
    this.type = CzInputType.text,
    this.placeholder,
    this.autofillHints,
    this.textInputAction,
    this.error,
    this.enabled = true,
  });

  final TextEditingController? controller;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final CzInputType type;
  final String? placeholder;
  final Iterable<String>? autofillHints;
  final TextInputAction? textInputAction;
  final bool? error;
  final bool enabled;

  @override
  State<CzTextInput> createState() => _CzTextInputState();
}

class _CzTextInputState extends State<CzTextInput> {
  final _focus = FocusNode();
  bool _reveal = false;

  @override
  void initState() {
    super.initState();
    _focus.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final field = CzField.of(context);
    final invalid = widget.error ?? field?.invalid ?? false;
    final focused = _focus.hasFocus;
    final password = widget.type == CzInputType.password;
    final input = TextField(
      controller: widget.controller,
      focusNode: _focus,
      onChanged: widget.onChanged,
      onSubmitted: widget.onSubmitted,
      enabled: widget.enabled,
      obscureText: password && !_reveal,
      autocorrect: !password,
      enableSuggestions: !password,
      autofillHints: widget.autofillHints,
      textInputAction: widget.textInputAction,
      keyboardType: switch (widget.type) {
        CzInputType.email => TextInputType.emailAddress,
        CzInputType.phone => TextInputType.phone,
        CzInputType.number => const TextInputType.numberWithOptions(decimal: true),
        CzInputType.password || CzInputType.text => TextInputType.text,
      },
      style: czTextStyle(size: 14, weight: 400, color: c.text),
      cursorColor: c.primary,
      decoration: InputDecoration.collapsed(
        hintText: widget.placeholder,
        hintStyle: czTextStyle(size: 14, weight: 400, color: c.textFaint),
      ),
    );
    final revealLabel = _reveal ? 'Hide password' : 'Show password';
    return Semantics(
      label: field?.label,
      child: Opacity(
        opacity: widget.enabled ? 1 : 0.55,
        child: GestureDetector(
          onTap: _focus.requestFocus,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 150),
            height: 44,
            decoration: BoxDecoration(
              color: c.bgSurface,
              borderRadius: BorderRadius.circular(t.radius.input),
              border: Border.all(color: invalid ? c.error : (focused ? c.primary : c.borderStrong)),
              boxShadow: focused ? [BoxShadow(color: invalid ? c.errorBg : c.primaryTint, spreadRadius: 3)] : const [],
            ),
            child: Row(
              children: [
                const SizedBox(width: 12),
                Expanded(child: input),
                if (password) ...[
                  const SizedBox(width: 5),
                  Semantics(
                    button: true,
                    label: revealLabel,
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: () => setState(() => _reveal = !_reveal),
                      child: SizedBox.square(
                        dimension: 40,
                        child: Center(
                          child: CzIcon(_reveal ? CzIcons.eyeOff : CzIcons.eye, size: 18, color: c.textSoft),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 1),
                ] else
                  const SizedBox(width: 12),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
