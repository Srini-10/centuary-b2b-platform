import 'package:flutter/material.dart';

import '../theme/cz_theme.dart';
import 'cz_field.dart';

class CzTextArea extends StatefulWidget {
  const CzTextArea({super.key, this.controller, this.onChanged, this.placeholder, this.rows = 3, this.error});

  final TextEditingController? controller;
  final ValueChanged<String>? onChanged;
  final String? placeholder;
  final int rows;
  final bool? error;

  @override
  State<CzTextArea> createState() => _CzTextAreaState();
}

class _CzTextAreaState extends State<CzTextArea> {
  final _focus = FocusNode();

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
    return Semantics(
      label: field?.label,
      child: GestureDetector(
        onTap: _focus.requestFocus,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 150),
          padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 12),
          decoration: BoxDecoration(
            color: c.bgSurface,
            borderRadius: BorderRadius.circular(t.radius.input),
            border: Border.all(color: invalid ? c.error : (focused ? c.primary : c.borderStrong)),
            boxShadow: focused ? [BoxShadow(color: invalid ? c.errorBg : c.primaryTint, spreadRadius: 3)] : const [],
          ),
          child: TextField(
            controller: widget.controller,
            focusNode: _focus,
            onChanged: widget.onChanged,
            minLines: widget.rows,
            maxLines: null,
            keyboardType: TextInputType.multiline,
            style: czTextStyle(size: 14, weight: 400, color: c.text, height: 1.5),
            cursorColor: c.primary,
            decoration: InputDecoration.collapsed(
              hintText: widget.placeholder,
              hintStyle: czTextStyle(size: 14, weight: 400, color: c.textFaint, height: 1.5),
            ),
          ),
        ),
      ),
    );
  }
}
