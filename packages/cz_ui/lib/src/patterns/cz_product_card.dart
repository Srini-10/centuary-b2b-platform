import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

import '../components/cz_badge.dart';
import '../components/cz_card.dart';
import '../components/cz_product_image.dart';
import '../theme/cz_theme.dart';
import '../theme/cz_tokens.g.dart';

// The customer catalogue card: photo (with Modern's volume ribbon), width and unit badges, two-line name, price and an ADD or stepper slot.
class CzProductCard extends StatelessWidget {
  const CzProductCard({
    super.key,
    required this.name,
    required this.size,
    required this.unit,
    this.shades,
    required this.price,
    required this.priceNote,
    required this.action,
    required this.onOpen,
    this.imageUrl,
    this.ribbon,
  });

  final String name;
  final String? size;
  final String unit;
  // A line under the name; leave it out when there is nothing to say.
  final String? shades;
  final String price;
  final String priceNote;
  final Widget action;
  final VoidCallback onOpen;
  final String? imageUrl;
  final String? ribbon;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final modern = t.key == CzThemeKey.modern;
    return CzCard(
      pad: 10,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onOpen,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Stack(
                  children: [
                    CzProductImage(height: 86, url: imageUrl, decodeWidth: MediaQuery.sizeOf(context).width / 2),
                    if (modern && ribbon != null)
                      Container(
                        padding: const EdgeInsets.symmetric(vertical: 3, horizontal: 8),
                        decoration: BoxDecoration(
                          color: czBrand[800],
                          borderRadius: BorderRadius.only(
                            topLeft: Radius.circular(t.radius.image),
                            bottomRight: const Radius.circular(8),
                          ),
                        ),
                        child: Text(
                          ribbon!,
                          style: czTextStyle(
                            size: 10,
                            weight: 800,
                            color: CzExtra.white,
                            height: 1.4,
                            letterSpacing: 0.3,
                          ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 7),
                Wrap(
                  spacing: 5,
                  runSpacing: 5,
                  children: [
                    if (size case final size?) CzBadge(size, tone: modern ? CzBadgeTone.mute : CzBadgeTone.brand),
                    CzBadge(unit, tone: CzBadgeTone.mute),
                  ],
                ),
                const SizedBox(height: 6),
                ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 32),
                  child: Text(
                    name,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: czTextStyle(size: 12.5, weight: t.font.wBold, color: c.text, height: 1.3),
                  ),
                ),
                if (shades case final shades? when shades.isNotEmpty)
                  Text(shades, style: czTextStyle(size: 10.5, weight: 400, color: c.textSoft)),
              ],
            ),
          ),
          const Spacer(),
          const SizedBox(height: 8),
          _PriceRow(
            price: Text(
              price,
              style: czTextStyle(size: 14.5, weight: t.font.wBold, color: c.text),
            ),
            note: Text(priceNote, style: czTextStyle(size: 9.5, weight: 400, color: c.textSoft)),
            minPriceWidth: _minContent(price, 14.5, t.font.wBold, priceNote, MediaQuery.textScalerOf(context)),
            // A stepper a hair wider than a 320 dp card shrinks to fit rather than leaving the card.
            action: FittedBox(fit: BoxFit.scaleDown, alignment: Alignment.centerRight, child: action),
          ),
        ],
      ),
    );
  }
}

// CSS never breaks a word to fit: the price column keeps at least its widest word, measured at the user's text size.
double _minContent(String price, double size, int weight, String note, TextScaler scaler) {
  double width(String text, double fontSize, int fontWeight) {
    final painter = TextPainter(
      text: TextSpan(
        text: text,
        style: czTextStyle(size: fontSize, weight: fontWeight, color: const Color(0xFF000000)),
      ),
      textDirection: TextDirection.ltr,
      textScaler: scaler,
    )..layout();
    final result = painter.width;
    painter.dispose();
    return result;
  }

  return [
    width(price, size, weight),
    for (final word in note.split(' ')) width(word, 9.5, 400),
  ].reduce((a, b) => a > b ? a : b);
}

class _PriceRow extends MultiChildRenderObjectWidget {
  _PriceRow({required Widget price, required Widget note, required this.minPriceWidth, required Widget action})
    : super(
        children: [
          Column(crossAxisAlignment: CrossAxisAlignment.start, children: [price, note]),
          action,
        ],
      );

  final double minPriceWidth;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderPriceRow(minPriceWidth);

  @override
  void updateRenderObject(BuildContext context, _RenderPriceRow renderObject) =>
      renderObject.minPriceWidth = minPriceWidth;
}

class _PriceRowData extends ContainerBoxParentData<RenderBox> {}

class _RenderPriceRow extends RenderBox
    with
        ContainerRenderObjectMixin<RenderBox, _PriceRowData>,
        RenderBoxContainerDefaultsMixin<RenderBox, _PriceRowData> {
  _RenderPriceRow(this._minPriceWidth);

  static const _gap = 6.0;
  static const _rowGap = 8.0;
  double _minPriceWidth;

  set minPriceWidth(double value) {
    if (value == _minPriceWidth) return;
    _minPriceWidth = value;
    markNeedsLayout();
  }

  @override
  void setupParentData(RenderBox child) {
    if (child.parentData is! _PriceRowData) child.parentData = _PriceRowData();
  }

  // On narrow cards (320–375 dp phones, large text) the price and a stepper can't share a line; the stepper then moves
  // under the price instead of running past the card edge, where it could not be tapped.
  bool _stacked(double width, double actionWidth) => _minPriceWidth + _gap + actionWidth > width;

  // Intrinsic sizes let the catalogue rows and the carousel size cards to the tallest one.
  double _heightFor(double width) {
    final price = firstChild!;
    final action = childAfter(price)!;
    final actionWidth = action.getMaxIntrinsicWidth(double.infinity);
    if (_stacked(width, actionWidth)) {
      return price.getMaxIntrinsicHeight(width) + _rowGap + action.getMaxIntrinsicHeight(width);
    }
    final priceWidth = (width - _gap - actionWidth).clamp(_minPriceWidth, double.infinity);
    final priceHeight = price.getMaxIntrinsicHeight(priceWidth);
    final actionHeight = action.getMaxIntrinsicHeight(double.infinity);
    return priceHeight > actionHeight ? priceHeight : actionHeight;
  }

  @override
  double computeMinIntrinsicHeight(double width) => _heightFor(width);

  @override
  double computeMaxIntrinsicHeight(double width) => _heightFor(width);

  @override
  double computeMinIntrinsicWidth(double height) {
    final action = childAfter(firstChild!)!.getMinIntrinsicWidth(height);
    return _minPriceWidth > action ? _minPriceWidth : action;
  }

  @override
  double computeMaxIntrinsicWidth(double height) =>
      firstChild!.getMaxIntrinsicWidth(height) + _gap + childAfter(firstChild!)!.getMaxIntrinsicWidth(height);

  @override
  void performLayout() {
    final price = firstChild!;
    final action = childAfter(price)!;
    final maxWidth = constraints.maxWidth;
    action.layout(BoxConstraints(maxWidth: maxWidth), parentUsesSize: true);
    final priceData = price.parentData! as _PriceRowData;
    final actionData = action.parentData! as _PriceRowData;
    if (_stacked(maxWidth, action.size.width)) {
      price.layout(BoxConstraints(maxWidth: maxWidth), parentUsesSize: true);
      priceData.offset = Offset.zero;
      actionData.offset = Offset(maxWidth - action.size.width, price.size.height + _rowGap);
      size = constraints.constrain(Size(maxWidth, price.size.height + _rowGap + action.size.height));
      return;
    }
    final priceWidth = (maxWidth - _gap - action.size.width).clamp(_minPriceWidth, double.infinity);
    price.layout(BoxConstraints(maxWidth: priceWidth), parentUsesSize: true);
    final height = price.size.height > action.size.height ? price.size.height : action.size.height;
    priceData.offset = Offset(0, (height - price.size.height) / 2);
    actionData.offset = Offset(priceWidth + _gap, (height - action.size.height) / 2);
    size = constraints.constrain(Size(maxWidth, height));
  }

  @override
  void paint(PaintingContext context, Offset offset) => defaultPaint(context, offset);

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) =>
      defaultHitTestChildren(result, position: position);
}
