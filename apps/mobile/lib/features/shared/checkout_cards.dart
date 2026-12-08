import 'dart:async';

import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/api_failure.dart';
import '../../core/api/generated/export.dart';
import '../../core/domain/ordering.dart';
import '../../core/domain/pricing.dart' show ProformaTotals;
import '../../data/cart_repository.dart';

// The cart's line cards: stepper (0 removes), quantity sheet and remove with a confirm.
class CartLines extends ConsumerWidget {
  const CartLines({super.key, required this.lines, required this.removeNote});

  final List<CartLine> lines;
  // "from your cart" on the customer's confirm; the agent's ends at "removed".
  final String removeNote;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cart = ref.read(cartProvider.notifier);
    Future<void> guard(Future<void> Function() action, [String? done]) async {
      try {
        await action();
        if (done != null && context.mounted) showCzToast(context, done);
      } catch (error) {
        if (context.mounted) showCzToast(context, ApiFailure.from(error).message, tone: CzToastTone.err);
      }
    }

    return CzStack(
      gap: 12,
      children: [
        for (final line in lines)
          CzCartLine(
            name: line.name,
            detail: _lineDetail(line),
            qty: line.qty,
            amount: inr(line.qty * line.price),
            imageUrl: line.imageUrl,
            onStep: (qty) => guard(() => cart.step(line, qty), qty <= 0 ? 'Removed from cart' : null),
            onEdit: () async {
              final value = await showCzQtySheet(
                context,
                title: 'Edit quantity',
                ctaLabel: 'Update quantity',
                product: CzQtyProduct(
                  name: line.name,
                  price: line.price,
                  kilograms: line.unit == Unit.kgs,
                  unitLabel: unitAbbr(line.unit),
                  shortNo: line.shortNo,
                ),
                initial: CzQtyValue(
                  byTan: line.tan != null,
                  qty: line.qty,
                  tan: line.tan,
                  cutPiece: line.cutPiece,
                  cutLen: line.cutLen,
                ),
              );
              if (value != null) await guard(() => cart.setQuantity(line, value));
            },
            onRemove: () async {
              final confirmed = await showCzConfirm(
                context,
                title: 'Remove from cart?',
                body: '${line.name} (${qtyText(line.qty)} ${unitAbbr(line.unit)}) will be removed$removeNote.',
                confirmLabel: 'Remove',
                danger: true,
              );
              if (confirmed) await guard(() => cart.remove(line), 'Removed from cart');
            },
          ),
      ],
    );
  }
}

class PaymentModeCard extends StatelessWidget {
  const PaymentModeCard({super.key, required this.cart, required this.onChanged, this.customer = false});

  final Cart cart;
  final ValueChanged<PayMode> onChanged;
  // The customer also reads what the offer means and the minimum when none applies.
  final bool customer;

  @override
  Widget build(BuildContext context) {
    final proforma = cart.checkout.payMode == PayMode.proforma;
    final offer = cartOffer(cart);
    final proformaOffers = [
      for (final o in cart.offers)
        if (o.type == OfferType.proforma) o,
    ];
    final minimum = proformaOffers.isEmpty
        ? null
        : proformaOffers.map((o) => o.minAmount).reduce((a, b) => a < b ? a : b);
    return CzCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const CzSectionTitle('Payment mode'),
          Align(
            alignment: Alignment.centerLeft,
            child: CzSegmentedControl<PayMode>(
              value: cart.checkout.payMode,
              onChanged: onChanged,
              segments: const [
                CzSegment(PayMode.normal, 'Normal payment'),
                CzSegment(PayMode.proforma, 'Proforma (advance)'),
              ],
            ),
          ),
          if (proforma && offer != null) ...[
            const SizedBox(height: 10),
            CzNotice(
              customer
                  ? '${offer.label} applies — pay the full advance now against a proforma invoice.'
                  : '${offer.label} applies.',
              icon: customer ? CzIcons.badgeCheck : null,
              tone: CzNoticeTone.success,
            ),
          ] else if (proforma && customer && minimum != null) ...[
            const SizedBox(height: 10),
            CzText(
              "No proforma offer applies yet — minimum order value ${inr(minimum)}. You'll still pay 100% in advance against a proforma invoice.",
              size: 11.5,
              tone: CzTextTone.soft,
              height: 1.5,
            ),
          ],
        ],
      ),
    );
  }
}

// Ready or scheduled delivery, transport and remarks. Remarks save once typing pauses.
class DeliveryCard extends StatefulWidget {
  const DeliveryCard({
    super.key,
    required this.checkout,
    required this.onChanged,
    required this.lockNote,
    required this.remarksLabel,
    required this.remarksHint,
    this.placeHint = "Leave blank to use the party's address",
  });

  final Checkout checkout;
  final ValueChanged<Checkout> onChanged;
  final String lockNote;
  final String remarksLabel;
  final String remarksHint;
  final String placeHint;

  @override
  State<DeliveryCard> createState() => _DeliveryCardState();
}

class _DeliveryCardState extends State<DeliveryCard> {
  late final _remarks = TextEditingController(text: widget.checkout.remarks);
  late final _place = TextEditingController(text: widget.checkout.deliveryPlace);
  // Each typed field has its own timer, so typing in one never cancels the other's pending save.
  Timer? _typingRemarks;
  Timer? _typingPlace;

  @override
  void didUpdateWidget(covariant DeliveryCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.checkout.remarks != widget.checkout.remarks &&
        !(_typingRemarks?.isActive ?? false) &&
        _remarks.text != widget.checkout.remarks) {
      _remarks.text = widget.checkout.remarks;
    }
    if (oldWidget.checkout.deliveryPlace != widget.checkout.deliveryPlace &&
        !(_typingPlace?.isActive ?? false) &&
        _place.text.trim() != widget.checkout.deliveryPlace) {
      _place.text = widget.checkout.deliveryPlace;
    }
  }

  @override
  void dispose() {
    _typingRemarks?.cancel();
    _typingPlace?.cancel();
    _remarks.dispose();
    _place.dispose();
    super.dispose();
  }

  void _saveRemarks(String text) {
    _typingRemarks?.cancel();
    _typingRemarks = Timer(
      const Duration(milliseconds: 500),
      () => widget.onChanged(widget.checkout.copyWith(remarks: text)),
    );
  }

  void _savePlace(String text) {
    _typingPlace?.cancel();
    _typingPlace = Timer(
      const Duration(milliseconds: 500),
      () => widget.onChanged(widget.checkout.copyWith(deliveryPlace: text.trim())),
    );
  }

  @override
  Widget build(BuildContext context) {
    final checkout = widget.checkout;
    final scheduled = checkout.deliveryMode == DeliveryMode.scheduledDelivery;
    return CzCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const CzSectionTitle('Delivery details'),
          CzStack(
            gap: 11,
            children: [
              CzDeliveryOptions(
                scheduled: scheduled,
                date: checkout.deliveryDate ?? '',
                lockNote: widget.lockNote,
                onScheduled: (on) => widget.onChanged(
                  checkout.copyWith(
                    deliveryMode: on ? DeliveryMode.scheduledDelivery : DeliveryMode.readyDelivery,
                    deliveryDate: on ? checkout.deliveryDate : null,
                  ),
                ),
                onDate: (date) => widget.onChanged(checkout.copyWith(deliveryDate: date)),
              ),
              CzField(
                label: 'Transport preference',
                child: CzSelect<String>(
                  value: checkout.transport.isEmpty ? null : checkout.transport,
                  placeholder: 'Select transport',
                  options: [for (final option in transportOptions) CzSegment(option, option)],
                  onChanged: (transport) => widget.onChanged(checkout.copyWith(transport: transport)),
                ),
              ),
              CzField(
                label: 'Delivery place (optional)',
                hint: widget.placeHint,
                child: CzTextInput(
                  controller: _place,
                  placeholder: 'e.g. Godown, 12 Mill Road, Salem',
                  onChanged: _savePlace,
                ),
              ),
              CzField(
                label: widget.remarksLabel,
                child: CzTextArea(
                  controller: _remarks,
                  rows: 2,
                  placeholder: widget.remarksHint,
                  onChanged: _saveRemarks,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class SummaryCard extends StatelessWidget {
  const SummaryCard({super.key, required this.totals});

  final ProformaTotals totals;

  @override
  Widget build(BuildContext context) => CzCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const CzSectionTitle('Summary'),
        CzTotalsBlock(
          subtotal: totals.subtotal,
          discountPct: totals.discountPct,
          discount: totals.discount,
          taxable: totals.taxable,
          cgst: totals.cgst,
          sgst: totals.sgst,
          total: totals.total,
          proformaPct: totals.proformaPct,
          proformaDiscount: totals.proformaDiscount,
          showSlab: true,
          hideTax: true,
        ),
      ],
    ),
  );
}

// Colour, size and GSM only for older lines that have them, then the cut.
String _lineDetail(CartLine line) {
  final variant = variantText(color: line.color, size: line.size, gsm: line.gsm);
  final cut = cutSuffix(tan: line.tan, cutPiece: line.cutPiece, cutLen: line.cutLen, unit: line.unit);
  // cutSuffix leads with " · "; with no variant the line starts at the cut.
  return variant.isEmpty ? (cut.startsWith(' · ') ? cut.substring(3) : cut) : variant + cut;
}
