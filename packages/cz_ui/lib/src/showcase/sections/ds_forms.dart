import 'package:flutter/widgets.dart';

import '../../components/cz_card.dart';
import '../../components/cz_checkbox.dart';
import '../../components/cz_field.dart';
import '../../components/cz_search_bar.dart';
import '../../components/cz_segmented_control.dart';
import '../../components/cz_select.dart';
import '../../components/cz_stepper.dart';
import '../../components/cz_text_input.dart';
import '../../components/cz_toaster.dart';
import '../../components/cz_toggle.dart';
import '../../theme/cz_theme.dart';
import '../ds_parts.dart';

class DsForms extends StatefulWidget {
  const DsForms({super.key});

  @override
  State<DsForms> createState() => _DsFormsState();
}

class _DsFormsState extends State<DsForms> {
  final _name = TextEditingController(text: 'Sri Lakshmi Textiles');
  final _gst = TextEditingController(text: '33AAB-BAD');
  final _search = TextEditingController();
  String _fabric = 'Cotton Poplin';
  bool _toggle = true;
  bool _stock = true;
  num _qty = 500;

  @override
  void dispose() {
    _name.dispose();
    _gst.dispose();
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return DsSection(
      number: '05',
      title: 'Form elements',
      sub: const Text('Focus draws the brand ring; errors switch the border and message to the deep error red.'),
      child: CzCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 16,
          children: [
            CzField(
              label: 'Input (tap to focus)',
              child: CzTextInput(controller: _name),
            ),
            CzField(
              label: 'Input — error state',
              error: 'GST number looks invalid',
              child: CzTextInput(controller: _gst),
            ),
            CzField(
              label: 'Dropdown',
              child: CzSelect<String>(
                value: _fabric,
                onChanged: (v) => setState(() => _fabric = v),
                options: const [
                  CzSegment('Cotton Poplin', 'Cotton Poplin'),
                  CzSegment('Voile', 'Voile'),
                  CzSegment('Suiting', 'Suiting'),
                ],
              ),
            ),
            CzField(
              label: 'Search bar',
              child: CzSearchBar(controller: _search, placeholder: 'Search fabrics'),
            ),
            CzField(
              label: 'Toggle & checkbox',
              child: _ControlRow(
                child: Row(
                  spacing: 18,
                  children: [
                    CzToggle(
                      label: 'Toggle',
                      on: _toggle,
                      onChanged: (on) {
                        setState(() => _toggle = on);
                        showCzToast(context, 'Toggled');
                      },
                    ),
                    CzCheckbox(
                      on: _stock,
                      label: 'In stock only',
                      onChanged: (on) {
                        setState(() => _stock = on);
                        showCzToast(context, 'Checked');
                      },
                    ),
                  ],
                ),
              ),
            ),
            CzField(
              label: 'Quantity stepper',
              child: _ControlRow(
                child: CzStepper(qty: _qty, onChanged: (q) => setState(() => _qty = q)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// A control-height row like the prototype's: taller touch controls overflow it evenly instead of growing the field.
class _ControlRow extends StatelessWidget {
  const _ControlRow({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: context.cz.space.controlH,
    child: OverflowBox(
      minWidth: 0,
      minHeight: 0,
      maxHeight: double.infinity,
      alignment: Alignment.centerLeft,
      child: child,
    ),
  );
}
