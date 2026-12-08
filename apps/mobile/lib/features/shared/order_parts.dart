import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';

import '../../core/api/generated/export.dart';
import '../../core/domain/ordering.dart';
import 'invoice_sheet.dart';

// Pieces of the order detail both apps show.
// An approved order is dated by the approval that made it; a request still waiting shows the day it was raised.
String orderSub(OrderDetail o) =>
    '${fmtDate(o.orderedAt ?? o.placedAt)}${o.lr.isEmpty ? '' : ' · LR ${o.lr}'}';

List<Widget> reasonBoxes(OrderDetail o) => [
  if (o.status == OrderStatus.rejected)
    CzReasonBox(tone: CzReasonTone.rejected, label: 'Rejected by Centuary:', reason: o.rejectReason),
  if (o.status == OrderStatus.onHold) CzReasonBox(tone: CzReasonTone.hold, label: 'On hold:', reason: o.holdReason),
];

// Colour and size only for older orders that have them.
String lineDetail(OrderLine l) {
  final variant = [
    if (l.color != null && l.color!.isNotEmpty) l.color!,
    if (l.size != null && l.size!.isNotEmpty) l.size!,
  ];
  return [...variant, '${qtyText(l.qty)} ${unitAbbr(l.unit)} × ${inr(l.price)}'].join(' · ') +
      cutSuffix(tan: l.tan, cutPiece: l.cutPiece, cutLen: l.cutLen, unit: l.unit, bracketed: true);
}

// The party as this order booked it: Tally's GSTIN and phone, kept from the approval even if the ledger changes later.
class PartyCard extends StatelessWidget {
  const PartyCard({super.key, required this.order, required this.title});

  final OrderDetail order;
  final String title;

  @override
  Widget build(BuildContext context) {
    final o = order;
    return CzCard(
      pad: 12,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          CzSectionTitle(title),
          CzKeyValueRow(label: 'Contact', value: '${o.customer.contact} · ${o.bookedMobile}'),
          CzKeyValueRow(label: 'GST no.', value: o.bookedGstNo.isEmpty ? 'Not held in Tally' : o.bookedGstNo),
          CzKeyValueRow(label: 'Ship to', value: o.customer.address, divider: false),
        ],
      ),
    );
  }
}

class OrderItemsCard extends StatelessWidget {
  const OrderItemsCard({super.key, required this.order, required this.rejectedLabel, this.showSlab = false});

  final OrderDetail order;
  final String rejectedLabel;
  final bool showSlab;

  @override
  Widget build(BuildContext context) {
    final t = order.totals;
    return CzCard(
      pad: 12,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const CzSectionTitle('Items'),
          for (final line in order.lines)
            CzOrderItem(
              name: line.name,
              detail: lineDetail(line),
              amount: inr(line.qty * line.price),
              rejection: line.lineStatus == LineStatus.rejected ? '$rejectedLabel: ${line.rejectReason}' : null,
            ),
          const SizedBox(height: 6),
          CzTotalsBlock(
            subtotal: t.subtotal,
            discountPct: t.discountPct,
            discount: t.discount,
            taxable: t.taxable,
            cgst: t.cgst,
            sgst: t.sgst,
            igst: t.igst,
            total: t.total,
            proformaPct: t.proformaPct,
            proformaDiscount: t.proformaDiscount,
            showSlab: showSlab,
            hideTax: true,
          ),
        ],
      ),
    );
  }
}

// The customer's card always states the cut and shows the LR number; the agent's shows the cut only when there is one.
class FulfilmentCard extends StatelessWidget {
  const FulfilmentCard({super.key, required this.order, required this.title, this.customer = false});

  final OrderDetail order;
  final String title;
  final bool customer;

  @override
  Widget build(BuildContext context) {
    final o = order;
    final scheduled = o.deliveryMode == DeliveryMode.scheduledDelivery;
    final lineCuts = o.lines.any((l) => (l.cutLen ?? 0) > 0 || (l.cutPiece ?? 0) > 0);
    final cut = o.cutLength != null
        ? '${qtyText(o.cutLength!)} m'
        : (lineCuts ? 'As per line items' : (customer ? 'Not specified' : null));
    final voucher = (o.voucherNo != null && o.voucherNo!.isNotEmpty)
        ? o.voucherNo!.join(', ')
        : (o.tally?.voucherNo.isNotEmpty == true ? o.tally!.voucherNo : '');
    final tallyState = switch (o.tally?.state) {
      OrderTallyState.inTally => 'In Tally',
      OrderTallyState.queued => 'Waiting to send',
      OrderTallyState.failed || OrderTallyState.$unknown || null => null,
    };
    final transport = o.transport.isNotEmpty ? o.transport : (o.tally?.transporterName ?? '');
    final deliveryPlace = o.deliveryPlace.isNotEmpty ? o.deliveryPlace : (o.tally?.deliveryPlace ?? '');
    final ordered = roundQty(
      o.lines.where((l) => l.lineStatus != LineStatus.rejected).fold<num>(0, (s, l) => s + l.qty),
    );
    final packed = roundQty(
      o.slips.where((s) => s.status == SlipStatus.completed).fold<num>(0, (s, slip) => s + slip.metres),
    );
    final rows = <(String, String, Widget?)>[
      // The two dates the office keeps apart: the day the request came in, and the approval that made it an order.
      ('Requested on', fmtDate(o.placedAt), null),
      ('Order date', o.orderedAt == null ? 'Set when the office approves' : fmtDate(o.orderedAt!), null),
      if (o.status != OrderStatus.pendingApproval)
        ('Packing status', packingProgressLabel(ordered, packed, fullyPacked: o.fullyPacked), null),
      if (voucher.isNotEmpty) ('Tally Voucher No.', voucher, null),
      if (o.tally?.orderNo case final ordNo? when ordNo.isNotEmpty) ('Tally Order No.', ordNo, null),
      if (tallyState != null) ('Tally sync', tallyState, null),
      if (o.tally?.invoiceNo case final invNo? when invNo.isNotEmpty) ('Tally Invoice No.', invNo, null),
      (
        'Delivery type',
        o.deliveryMode.json ?? 'Unknown',
        customer
            ? Row(
                mainAxisSize: MainAxisSize.min,
                spacing: 6,
                children: [
                  CzIcon(scheduled ? CzIcons.calendarClock : CzIcons.zap, size: 13, tone: CzIconTone.primary),
                  CzText(o.deliveryMode.json ?? 'Unknown', size: 12.5, weight: context.cz.font.wSemi),
                ],
              )
            : null,
      ),
      if (o.deliveryDate case final date?) ('Scheduled dispatch', fmtDate(date), null),
      if (customer && o.expectedDelivery != null) ('Expected delivery', fmtDate(o.expectedDelivery!), null),
      if (cut != null) ('Cut length', cut, null),
      if (o.lr.isNotEmpty) ('LR number', o.lr, null),
      if (transport.isNotEmpty) ('Transport', transport, null),
      if (deliveryPlace.isNotEmpty) ('Delivery place', deliveryPlace, null),
      if (o.remarks.isNotEmpty) ('Remarks', o.remarks, null),
      if (o.tally?.narration case final narr? when narr.isNotEmpty) ('Tally narration', narr, null),
    ];
    return CzCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          CzSectionTitle(title),
          for (var i = 0; i < rows.length; i++)
            CzKeyValueRow(
              label: rows[i].$1,
              value: rows[i].$2,
              trailing: rows[i].$3,
              divider: i < rows.length - 1,
            ),
        ],
      ),
    );
  }
}

class PaymentSummaryCard extends StatelessWidget {
  const PaymentSummaryCard({super.key, required this.order});

  final OrderDetail order;

  @override
  Widget build(BuildContext context) {
    final adv = order.advance;
    if (adv == null) return const SizedBox.shrink();
    return CzCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const CzSectionTitle('Payment recorded'),
          CzKeyValueRow(label: 'Method', value: adv.method.json ?? 'Bank Transfer'),
          CzKeyValueRow(label: 'Reference no.', value: adv.ref),
          CzKeyValueRow(label: 'Amount received', value: inr(adv.amount)),
          CzKeyValueRow(label: 'Received on', value: fmtDate(adv.at), divider: adv.notes.isNotEmpty),
          if (adv.notes.isNotEmpty) CzKeyValueRow(label: 'Narration', value: adv.notes, divider: false),
        ],
      ),
    );
  }
}

class OrderDocumentsCard extends StatelessWidget {
  const OrderDocumentsCard({super.key, required this.order, this.agent = false});

  final OrderDetail order;
  final bool agent;

  @override
  Widget build(BuildContext context) {
    if (order.documents.isEmpty) return const SizedBox.shrink();
    return CzCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const CzSectionTitle('Linked invoices & documents'),
          for (var i = 0; i < order.documents.length; i++)
            CzListRow(
              icon: CzIcons.receipt,
              title: order.documents[i].ref,
              sub: order.documents[i].slipRef != null ? 'Slip ${order.documents[i].slipRef}' : order.documents[i].source.json,
              chevron: true,
              divider: i < order.documents.length - 1,
              onTap: () => showInvoiceSheet(
                context,
                MyInvoice(
                  id: order.documents[i].id,
                  number: order.documents[i].ref,
                  date: order.orderedAt ?? order.placedAt,
                  orderRef: order.ref,
                  customerId: order.customer.id,
                  business: order.customer.business,
                  total: order.totals.total,
                  paid: order.advance?.amount ?? 0,
                  payStatus: order.status == OrderStatus.closed ? PayStatus.closed : PayStatus.pendingPayment,
                  reminder: null,
                ),
                agent: agent,
              ),
            ),
        ],
      ),
    );
  }
}

class PackingSlipsCard extends StatelessWidget {
  const PackingSlipsCard({super.key, required this.order});

  final OrderDetail order;

  @override
  Widget build(BuildContext context) {
    if (order.slips.isEmpty) return const SizedBox.shrink();
    final ordered = roundQty(
      order.lines.where((l) => l.lineStatus != LineStatus.rejected).fold<num>(0, (s, l) => s + l.qty),
    );
    final packed = roundQty(
      order.slips.where((s) => s.status == SlipStatus.completed).fold<num>(0, (s, slip) => s + slip.metres),
    );
    final label = packingProgressLabel(ordered, packed, fullyPacked: order.fullyPacked);
    final partial = isPartiallyPackedMetres(ordered, packed, order.status);
    return CzCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          CzSectionTitle(
            'Packing slips',
            right: ordered > 0
                ? CzBadge(label, tone: partial ? CzBadgeTone.warn : CzBadgeTone.ok)
                : null,
          ),
          if (ordered > 0)
            CzKeyValueRow(
              label: 'Ordered vs packed',
              value: '${qtyText(packed)} / ${qtyText(ordered)} m',
            ),
          for (var i = 0; i < order.slips.length; i++)
            CzListRow(
              icon: CzIcons.packageOpen,
              title: '${order.slips[i].ref} · ${order.slips[i].packingType}',
              sub:
                  '${fmtDate(order.slips[i].date)} · ${order.slips[i].pieces} pcs${(order.slips[i].tallyDnNumber?.isNotEmpty ?? false) ? ' · Tally DN ${order.slips[i].tallyDnNumber}' : ''}',
              divider: i < order.slips.length - 1,
              trailing: Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                spacing: 3,
                children: [
                  CzText('${qtyText(order.slips[i].metres)} m', size: 12.5, weight: 700, numeric: true),
                  CzBadge(
                    order.slips[i].status.json ?? 'Completed',
                    tone: order.slips[i].status == SlipStatus.completed ? CzBadgeTone.ok : CzBadgeTone.warn,
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class TimelineCard extends StatelessWidget {
  const TimelineCard({super.key, required this.order});

  final OrderDetail order;

  @override
  Widget build(BuildContext context) => CzCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const CzSectionTitle('Status timeline'),
        CzTimeline(
          compact: true,
          steps: [
            for (final step in order.timeline)
              CzTimelineStep(
                state: step.state.json ?? 'Unknown',
                done: step.done,
                current: step.current,
                at: step.at,
                notes: step.notes,
              ),
          ],
        ),
      ],
    ),
  );
}
