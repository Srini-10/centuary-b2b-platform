import 'package:flutter/material.dart';

import '../components/cz_button.dart';
import '../components/cz_field.dart';
import '../components/cz_segmented_control.dart';
import '../components/cz_sheet.dart';
import '../components/cz_text_input.dart';
import '../format/cz_format.dart';
import '../foundations/cz_dashed.dart';
import '../foundations/cz_icon.dart';
import '../foundations/cz_icons.g.dart';
import '../foundations/cz_stack.dart';
import '../theme/cz_theme.dart';

const _defaultCut = 30;

class CzQtyProduct {
  const CzQtyProduct({
    required this.name,
    required this.price,
    required this.kilograms,
    required this.shortNo,
    this.unitLabel,
  });

  final String name;
  final num price;
  final bool kilograms;
  final String shortNo;
  final String? unitLabel;
}

class CzQtyValue {
  const CzQtyValue({required this.byTan, required this.qty, this.tan, this.cutPiece, this.cutLen});

  final bool byTan;
  final num qty;
  final num? tan;
  final num? cutPiece;
  final num? cutLen;
}

Future<CzQtyValue?> showCzQtySheet(
  BuildContext context, {
  required CzQtyProduct product,
  CzQtyValue? initial,
  String ctaLabel = 'Add to cart',
  String title = 'Order quantity',
}) => showCzSheet<CzQtyValue>(
  context,
  title: title,
  icon: CzIcons.ruler,
  builder: (context) {
    final t = context.cz;
    final unit = product.unitLabel ?? (product.kilograms ? 'kg' : 'm');
    return CzStack(
      gap: 12,
      children: [
        Text.rich(
          TextSpan(
            children: [
              TextSpan(text: '${product.name} · '),
              TextSpan(
                text: inr(product.price),
                style: TextStyle(fontVariations: [FontVariation.weight(t.font.wBold.toDouble())]),
              ),
              TextSpan(text: '/$unit · ${product.shortNo}'),
            ],
          ),
          style: czTextStyle(size: 12.5, weight: 400, color: t.color.textMid, height: 1.5),
        ),
        CzQtyPanel(
          product: product,
          initial: initial,
          ctaLabel: ctaLabel,
          onCancel: () => Navigator.of(context).pop(),
          onConfirm: (value) => Navigator.of(context).pop(value),
        ),
      ],
    );
  },
);

// Quantity by total metres (with an optional cut) or by tan × cut piece; a blank cut means no cut instruction.
class CzQtyPanel extends StatefulWidget {
  const CzQtyPanel({
    super.key,
    required this.product,
    required this.onConfirm,
    this.initial,
    this.onCancel,
    this.ctaLabel = 'Add to cart',
    this.extras,
    this.busy = false,
  });

  final CzQtyProduct product;
  final ValueChanged<CzQtyValue> onConfirm;
  final CzQtyValue? initial;
  final VoidCallback? onCancel;
  final String ctaLabel;
  final Widget? extras;
  // While the confirmed quantity is being sent, the button holds off a second tap.
  final bool busy;

  @override
  State<CzQtyPanel> createState() => _CzQtyPanelState();
}

class _CzQtyPanelState extends State<CzQtyPanel> {
  late bool _byTan = widget.initial?.byTan ?? false;
  late final _meter = TextEditingController(text: '${widget.initial?.qty ?? 500}');
  late final _tan = TextEditingController(text: '${widget.initial?.tan ?? 4}');
  late final _cut = TextEditingController(
    text: widget.initial?.cutPiece != null
        ? widget.initial!.cutPiece.toString()
        : widget.initial?.cutLen != null
            ? widget.initial!.cutLen.toString()
            : '',
  );

  @override
  void initState() {
    super.initState();
    for (final controller in [_meter, _tan, _cut]) {
      controller.addListener(() => setState(() {}));
    }
  }

  @override
  void dispose() {
    for (final controller in [_meter, _tan, _cut]) {
      controller.dispose();
    }
    super.dispose();
  }

  static num _n(TextEditingController c) => num.tryParse(c.text.trim()) ?? 0;

  static String _fmt(num v) => qtyLabel(v);

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final unit = widget.product.unitLabel ?? (widget.product.kilograms ? 'kg' : 'm');
    final cut = _n(_cut);
    final derived = metresFor(_n(_tan), cut);
    final qty = _byTan ? derived : _n(_meter);
    final error = _byTan
        ? (_n(_tan) == 0 || cut == 0 ? 'Enter both tan and cut piece' : null)
        : (_n(_meter) == 0 ? 'Enter the quantity in $unit' : null);
    final whole = cut > 0 ? (_n(_meter) / cut).floor() : 0;
    final remainder = cut > 0 ? jsRound((_n(_meter) - whole * cut) * 100) / 100 : 0;
    final body = czTextStyle(size: 11.5, weight: 400, color: c.textMid, height: 1.55);
    final bold = TextStyle(fontVariations: [FontVariation.weight(t.font.wBold.toDouble())], color: c.text);
    final mono = czMonoStyle(size: 11.5, color: c.textMid);
    final millBox = CustomPaint(
      foregroundPainter: CzDashedPainter(color: c.primarySoftBorder, radius: t.radius.input),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 13),
        decoration: BoxDecoration(color: c.bgSubtle, borderRadius: BorderRadius.circular(t.radius.input)),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 10,
          children: [
            Padding(
              padding: const EdgeInsets.only(top: 2),
              child: CzIcon(CzIcons.scissors, size: 14, color: c.primary),
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 2,
                children: [
                  Text(
                    'Instruction to the mill',
                    style: czTextStyle(size: 11.5, weight: t.font.wBold, color: c.text),
                  ),
                  Text.rich(
                    TextSpan(
                      children: [
                        const TextSpan(text: 'Cut every piece to '),
                        TextSpan(text: '${_fmt(cut)} $unit', style: bold),
                        const TextSpan(text: '. Example — '),
                        TextSpan(text: '${_fmt(_byTan ? derived : _n(_meter))} $unit', style: mono),
                        if (_byTan) ...[
                          const TextSpan(text: ' is '),
                          TextSpan(text: '${_fmt(_n(_tan))} × ${_fmt(cut)} $unit', style: bold),
                          const TextSpan(text: '.'),
                        ] else ...[
                          const TextSpan(text: ' becomes '),
                          TextSpan(text: '$whole × ${_fmt(cut)} $unit', style: bold),
                          if (remainder > 0) ...[
                            const TextSpan(text: ' + one short piece of '),
                            TextSpan(text: '${_fmt(remainder)} $unit', style: bold),
                          ],
                          const TextSpan(text: '.'),
                        ],
                      ],
                    ),
                    style: body,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
    return CzStack(
      gap: 13,
      children: [
        CzSegmentedControl<bool>(
          expand: true,
          value: _byTan,
          onChanged: (byTan) => setState(() => _byTan = byTan),
          segments: [
            CzSegment(false, 'Total ${unit == 'kg' ? 'weight' : 'metres'}'),
            const CzSegment(true, 'Tan × cut piece'),
          ],
        ),
        if (!_byTan) ...[
          CzField(
            label: 'Quantity ($unit)',
            required: true,
            error: error,
            hint: 'Sold in ${widget.product.kilograms ? 'kgs' : 'meters'}',
            child: CzTextInput(controller: _meter, type: CzInputType.number, placeholder: 'e.g. 500'),
          ),
          CzField(
            label: 'Cut ($unit)',
            hint: 'Optional — leave blank and the mill cuts as it sees fit',
            child: CzTextInput(controller: _cut, type: CzInputType.number, placeholder: 'e.g. $_defaultCut'),
          ),
          if (cut > 0)
            millBox
          else
            Text(
              'No cut specified — the order carries no cut instruction to the mill.',
              style: czTextStyle(size: 11.5, weight: 400, color: c.textFaint, height: 1.5),
            ),
        ] else ...[
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 11,
            children: [
              Expanded(
                child: CzField(
                  label: 'Tan',
                  required: true,
                  hint: 'Number of tans',
                  child: CzTextInput(controller: _tan, type: CzInputType.number, placeholder: 'e.g. 10'),
                ),
              ),
              Expanded(
                child: CzField(
                  label: 'Cut piece ($unit)',
                  required: true,
                  hint: 'Length per tan',
                  child: CzTextInput(controller: _cut, type: CzInputType.number, placeholder: 'e.g. $_defaultCut'),
                ),
              ),
            ],
          ),
          Container(
            padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 14),
            decoration: BoxDecoration(
              color: c.primarySoft,
              borderRadius: BorderRadius.circular(t.radius.input),
              border: Border.all(color: c.primarySoftBorder),
            ),
            child: Row(
              spacing: 10,
              children: [
                Expanded(
                  child: Text.rich(
                    TextSpan(
                      children: [
                        const TextSpan(text: 'Total '),
                        TextSpan(
                          text: '(${_fmt(_n(_tan))} tan × ${_fmt(cut)} $unit)',
                          style: czMonoStyle(size: 12, color: c.textMid),
                        ),
                      ],
                    ),
                    style: czTextStyle(size: 12, weight: 400, color: c.textMid),
                  ),
                ),
                Text(
                  '${_fmt(derived)} $unit',
                  style: czTextStyle(
                    size: 19,
                    weight: t.font.wBold,
                    color: c.primary,
                  ).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
                ),
              ],
            ),
          ),
          millBox,
          if (error case final error?)
            Row(
              spacing: 5,
              children: [
                CzIcon(CzIcons.alertTriangle, size: 12, color: c.error),
                Text(error, style: czTextStyle(size: 11.5, weight: 400, color: c.error)),
              ],
            ),
        ],
        ?widget.extras,
        Container(
          padding: const EdgeInsets.only(top: 11),
          decoration: BoxDecoration(
            border: Border(top: BorderSide(color: c.border)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            spacing: 8,
            children: [
              Flexible(
                child: Text('Line value (before GST)', style: czTextStyle(size: 12.5, weight: 400, color: c.textMid)),
              ),
              Text(
                inr(qty * widget.product.price),
                style: czTextStyle(
                  size: 16,
                  weight: t.font.wBold,
                  color: c.text,
                ).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
              ),
            ],
          ),
        ),
        Row(
          spacing: 9,
          children: [
            if (widget.onCancel case final cancel?)
              Expanded(
                child: CzButton(label: 'Cancel', variant: CzButtonVariant.ghost, full: true, onPressed: cancel),
              ),
            Expanded(
              child: CzButton(
                label: widget.ctaLabel,
                icon: CzIcons.shoppingCart,
                full: true,
                onPressed: error != null || widget.busy
                    ? null
                    : () => widget.onConfirm(
                        CzQtyValue(
                          byTan: _byTan,
                          qty: qty,
                          tan: _byTan ? _n(_tan) : null,
                          cutPiece: _byTan ? cut : null,
                          cutLen: !_byTan && cut > 0 ? cut : null,
                        ),
                      ),
              ),
            ),
          ],
        ),
      ],
    );
  }
}
