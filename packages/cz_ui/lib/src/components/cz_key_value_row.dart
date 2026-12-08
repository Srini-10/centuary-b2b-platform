import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

import '../foundations/cz_dashed.dart';
import '../theme/cz_theme.dart';

// Label left, value right. Each keeps its natural width while both fit; otherwise the label wraps within ~55% of the row
// and the value (addresses, emails, long names) wraps in the rest, so nothing paints past the card edge.
class CzKeyValueRow extends StatelessWidget {
  const CzKeyValueRow({
    super.key,
    required this.label,
    required this.value,
    this.divider = true,
    this.saving = false,
    this.trailing,
    this.leading,
  });

  final String label;
  final String value;
  final bool divider;
  final bool saving;
  // Replaces the value text, e.g. an icon beside the delivery type or a coloured amount.
  final Widget? trailing;
  // Replaces the label, e.g. a party name with its late-payer badge.
  final Widget? leading;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    // The dashed rule takes its own pixel below the row, as a CSS border does.
    final row = Padding(
      padding: EdgeInsets.only(top: 7, bottom: divider ? 8 : 7),
      child: _KeyValueLayout(
        children: [
          leading ?? Text(label, style: czTextStyle(size: 12, weight: 400, color: c.textSoft)),
          trailing != null
              ? Align(alignment: Alignment.centerRight, child: trailing)
              : Text(
                  value,
                  textAlign: TextAlign.right,
                  style: czTextStyle(
                    size: 12.5,
                    weight: t.font.wSemi,
                    color: saving ? c.success : c.text,
                  ).copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
                ),
        ],
      ),
    );
    return divider
        ? CustomPaint(
            painter: CzDashedPainter(color: c.border, line: true),
            child: row,
          )
        : row;
  }
}

class _KeyValueLayout extends MultiChildRenderObjectWidget {
  const _KeyValueLayout({required super.children});

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderKeyValue();
}

class _KeyValueData extends ContainerBoxParentData<RenderBox> {}

class _RenderKeyValue extends RenderBox
    with
        ContainerRenderObjectMixin<RenderBox, _KeyValueData>,
        RenderBoxContainerDefaultsMixin<RenderBox, _KeyValueData> {
  static const _gap = 14.0;
  static const _labelShare = 0.55;

  @override
  void setupParentData(RenderBox child) {
    if (child.parentData is! _KeyValueData) child.parentData = _KeyValueData();
  }

  RenderBox get _label => firstChild!;
  RenderBox get _value => childAfter(firstChild!)!;

  // The label's width at a given row width: its natural width if the value still fits beside it, else capped.
  (double, double) _widths(double width) {
    final label = _label.getMaxIntrinsicWidth(double.infinity);
    final value = _value.getMaxIntrinsicWidth(double.infinity);
    if (!width.isFinite) return (label, value);
    final room = (width - _gap).clamp(0.0, double.infinity).toDouble();
    final labelWidth = label + value <= room
        ? label
        : label.clamp(0.0, (room - value).clamp(room * _labelShare, room)).toDouble();
    return (labelWidth, (room - labelWidth).clamp(0.0, double.infinity).toDouble());
  }

  double _heightFor(double width) {
    final (labelWidth, valueWidth) = _widths(width);
    final label = _label.getMaxIntrinsicHeight(labelWidth);
    final value = _value.getMaxIntrinsicHeight(valueWidth);
    return label > value ? label : value;
  }

  @override
  double computeMinIntrinsicHeight(double width) => _heightFor(width);

  @override
  double computeMaxIntrinsicHeight(double width) => _heightFor(width);

  @override
  double computeMinIntrinsicWidth(double height) =>
      _label.getMinIntrinsicWidth(height) + _gap + _value.getMinIntrinsicWidth(height);

  @override
  double computeMaxIntrinsicWidth(double height) =>
      _label.getMaxIntrinsicWidth(height) + _gap + _value.getMaxIntrinsicWidth(height);

  Size _size(BoxConstraints constraints, Size Function(RenderBox child, BoxConstraints constraints) layout) {
    final (labelWidth, valueWidth) = _widths(constraints.maxWidth);
    final label = layout(_label, BoxConstraints(maxWidth: labelWidth));
    final value = layout(_value, BoxConstraints.tightFor(width: valueWidth));
    final width = constraints.maxWidth.isFinite ? constraints.maxWidth : labelWidth + _gap + valueWidth;
    return constraints.constrain(Size(width, label.height > value.height ? label.height : value.height));
  }

  @override
  Size computeDryLayout(BoxConstraints constraints) =>
      _size(constraints, (child, constraints) => child.getDryLayout(constraints));

  @override
  void performLayout() {
    size = _size(constraints, (child, constraints) {
      child.layout(constraints, parentUsesSize: true);
      return child.size;
    });
    (_label.parentData! as _KeyValueData).offset = Offset.zero;
    (_value.parentData! as _KeyValueData).offset = Offset(size.width - _value.size.width, 0);
  }

  @override
  void paint(PaintingContext context, Offset offset) => defaultPaint(context, offset);

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) =>
      defaultHitTestChildren(result, position: position);
}
