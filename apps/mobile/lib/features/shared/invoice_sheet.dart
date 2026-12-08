import 'dart:typed_data';

import 'package:cz_ui/cz_ui.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/api.dart';
import '../../core/api/generated/export.dart';
import '../../data/invoices_repository.dart';
import 'documents.dart';
import 'invoice_reminder.dart';
import 'load_state.dart';

// Opened from an invoice row; the agent's sheet adds the bill-to facts, the GST breakdown heading and the reminder.
Future<void> showInvoiceSheet(BuildContext context, MyInvoice invoice, {required bool agent}) =>
    presentCzSheet<void>(context, (_) => _InvoiceSheet(invoice: invoice, agent: agent));

class _InvoiceSheet extends ConsumerStatefulWidget {
  const _InvoiceSheet({required this.invoice, required this.agent});

  final MyInvoice invoice;
  final bool agent;

  @override
  ConsumerState<_InvoiceSheet> createState() => _InvoiceSheetState();
}

class _InvoiceSheetState extends ConsumerState<_InvoiceSheet> {
  bool _busy = false;

  // A manual invoice has the office's own PDF; anything else is drawn as the printed page.
  Future<void> _download(String? pdfUrl) async {
    final invoice = widget.invoice;
    final documents = ref.read(apiProvider).myDocuments;
    setState(() => _busy = true);
    var shared = false;
    if (pdfUrl != null && pdfUrl.isNotEmpty) {
      Uint8List? bytes;
      try {
        bytes = await _fetchPdf(pdfUrl);
      } catch (_) {
        // A signed link can expire while the sheet is open; fall back to the page the API builds.
      }
      if (!mounted) return;
      if (bytes != null) {
        await sharePdfBytes(context, name: invoice.number, bytes: bytes);
        shared = true;
      }
    }
    if (!mounted) return;
    if (!shared) {
      await sharePdf(
        context,
        name: invoice.number,
        page: () => documents.getMyInvoiceDocument(id: invoice.id),
      );
    }
    if (!mounted) return;
    // The agent's sheet closes once the PDF is handed over, as the prototype's did.
    if (widget.agent) return Navigator.of(context).pop();
    setState(() => _busy = false);
  }

  Future<Uint8List> _fetchPdf(String url) async {
    final response = await ref
        .read(dioProvider)
        .get<List<int>>(url, options: Options(responseType: ResponseType.bytes));
    return Uint8List.fromList(response.data ?? const []);
  }

  @override
  Widget build(BuildContext context) {
    final id = widget.invoice.id;
    final detail = ref.watch(myInvoiceProvider(id));
    return CzSheet(
      title: widget.invoice.number,
      icon: widget.agent ? CzIcons.receiptIndianRupee : null,
      actions: [
        CzButton(
          label: 'Download PDF',
          icon: CzIcons.download,
          variant: widget.agent ? CzButtonVariant.primary : CzButtonVariant.outline,
          onPressed: _busy ? null : () => _download(detail.value?.pdfUrl),
        ),
      ],
      child: LoadState(
        value: detail,
        loading: const CzSkeletonDetail(items: 3),
        onRetry: () => ref.invalidate(myInvoiceProvider(id)),
        builder: (invoice) => widget.agent ? _AgentInvoice(invoice) : _CustomerInvoice(invoice),
      ),
    );
  }
}

Widget _totalsBlock({
  required num subtotal,
  required num discountPct,
  required num discount,
  required num taxable,
  required num cgst,
  required num sgst,
  required num igst,
  required num total,
  required num proformaPct,
  required num proformaDiscount,
  num? roundOff,
  List<TallyLedgerRowOutput>? ledgerRows,
}) {
  if (ledgerRows != null && ledgerRows.isNotEmpty) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        CzKeyValueRow(label: 'Subtotal', value: inr(subtotal)),
        for (final r in ledgerRows)
          CzKeyValueRow(
            label: r.pct != 0 ? '${r.label} (${r.pct.abs()}%)' : r.label,
            value: '${r.amount < 0 ? '(-)' : ''}${inr(r.amount.abs())}',
          ),
        CzKeyValueRow(label: 'Total', value: inr(total), divider: false),
      ],
    );
  }
  return Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      CzTotalsBlock(
        subtotal: subtotal,
        discountPct: discountPct,
        discount: discount,
        taxable: taxable,
        cgst: cgst,
        sgst: sgst,
        igst: igst,
        total: total,
        proformaPct: proformaPct,
        proformaDiscount: proformaDiscount,
      ),
      if (roundOff case final r? when r.abs() >= 0.005)
        CzKeyValueRow(
          label: 'Round Off +/-',
          value: '${r < 0 ? '(-)' : ''}${inr(r.abs())}',
        ),
    ],
  );
}

Widget _totalsWidget(MyInvoiceDetail i) => _totalsBlock(
  subtotal: i.totals.subtotal,
  discountPct: i.totals.discountPct,
  discount: i.totals.discount,
  taxable: i.totals.taxable,
  cgst: i.totals.cgst,
  sgst: i.totals.sgst,
  igst: i.totals.igst,
  total: i.totals.total,
  proformaPct: i.totals.proformaPct,
  proformaDiscount: i.totals.proformaDiscount,
  roundOff: i.totals.roundOff,
  ledgerRows: i.ledgerRows,
);

Widget _paymentsSection(List<Payment> payments, {Advance? advance}) {
  if (payments.isEmpty && advance == null) return const SizedBox.shrink();
  return Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      const CzSectionTitle('Payments recorded'),
      if (advance != null)
        CzListRow(
          icon: CzIcons.badgeCheck,
          title: 'Advance · ${advance.method.json ?? 'Payment'} · ${inr(advance.amount)}',
          sub: 'Ref ${advance.ref} · ${fmtDate(advance.at)}${advance.notes.isNotEmpty ? ' · ${advance.notes}' : ''}',
          divider: payments.isNotEmpty,
        ),
      for (var idx = 0; idx < payments.length; idx++)
        CzListRow(
          icon: CzIcons.landmark,
          title: '${payments[idx].method.json ?? 'Payment'} · ${inr(payments[idx].amount)}',
          sub:
              'Ref ${payments[idx].ref} · ${fmtDate(payments[idx].receivedAt)}${payments[idx].notes.isNotEmpty ? ' · ${payments[idx].notes}' : ''}',
          divider: idx < payments.length - 1,
        ),
    ],
  );
}

List<Widget> _tallyMirrorSections(MyInvoiceDetail i) {
  final lines = i.lines ?? const [];
  final hasMeta = (i.baleNo?.isNotEmpty ?? false) ||
      (i.dispatchDocNo?.isNotEmpty ?? false) ||
      (i.eWayBillNo?.isNotEmpty ?? false) ||
      (i.deliveryNote?.isNotEmpty ?? false) ||
      (i.agentName?.isNotEmpty ?? false) ||
      (i.irn?.isNotEmpty ?? false) ||
      (i.paymentTerms?.isNotEmpty ?? false);
  return [
    if (hasMeta)
      Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const CzSectionTitle('Tally & dispatch details'),
          if (i.dispatchDocNo case final doc? when doc.isNotEmpty) CzKeyValueRow(label: 'Dispatch Doc No.', value: doc),
          if (i.baleNo case final bale? when bale.isNotEmpty) CzKeyValueRow(label: 'Bale No.', value: bale),
          if (i.deliveryNote case final dn? when dn.isNotEmpty)
            CzKeyValueRow(label: 'Delivery note', value: i.deliveryNoteDate?.isNotEmpty == true ? '$dn (${i.deliveryNoteDate})' : dn),
          if (i.agentName case final agent? when agent.isNotEmpty) CzKeyValueRow(label: 'Agent', value: agent),
          if (i.eWayBillNo case final ewb? when ewb.isNotEmpty)
            CzKeyValueRow(label: 'e-Way Bill No.', value: ewb),
          if (i.ackNo case final ack? when ack.isNotEmpty) CzKeyValueRow(label: 'e-Invoice Ack No.', value: ack),
          if (i.irn case final irn? when irn.isNotEmpty) CzKeyValueRow(label: 'IRN', value: irn),
          if (i.paymentTerms case final pt? when pt.isNotEmpty)
            CzKeyValueRow(label: 'Payment terms', value: pt, divider: false),
        ],
      ),
    if (lines.isNotEmpty)
      Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const CzSectionTitle('Items'),
          for (var idx = 0; idx < lines.length; idx++)
            CzKeyValueRow(
              label: '${lines[idx].desc} (${lines[idx].metres} m @ ${inr(lines[idx].rate)})',
              value: inr(lines[idx].amount),
              divider: idx < lines.length - 1,
            ),
        ],
      ),
  ];
}

// A balance still owed shows in the brand colour, a settled one in green.
CzKeyValueRow _balance(MyInvoiceDetail i, String label) {
  final balance = i.total - i.paid;
  return CzKeyValueRow(
    label: label,
    value: inr(balance),
    divider: false,
    trailing: CzText(
      inr(balance),
      size: 12.5,
      weight: 700,
      tone: balance > 0 ? CzTextTone.primary : CzTextTone.success,
      numeric: true,
    ),
  );
}

class _AgentInvoice extends StatelessWidget {
  const _AgentInvoice(this.invoice);

  final MyInvoiceDetail invoice;

  @override
  Widget build(BuildContext context) {
    final i = invoice;
    return CzStack(
      gap: 13,
      children: [
        CzSellerBox(name: i.seller.name, addr: i.seller.addr, gstin: i.seller.gstin),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            CzKeyValueRow(label: 'Billed to', value: i.business),
            CzKeyValueRow(label: 'GST no.', value: i.gstNo ?? '—'),
            CzKeyValueRow(label: 'Invoice date', value: fmtDate(i.date)),
            CzKeyValueRow(label: 'Linked order', value: i.orderRef),
          ],
        ),
        ..._tallyMirrorSections(i),
        _paymentsSection(i.payments),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const CzSectionTitle('GST breakdown'),
            _totalsWidget(i),
            CzKeyValueRow(label: 'Paid', value: inr(i.paid)),
            _balance(i, 'Balance'),
          ],
        ),
        CzInline(
          gap: 8,
          children: [
            CzStatusChip(i.payStatus.json ?? 'Unknown', kind: CzStatusKind.pay),
            if (i.reminder case final reminder?) InvoiceReminder(reminder),
          ],
        ),
      ],
    );
  }
}

class _CustomerInvoice extends StatelessWidget {
  const _CustomerInvoice(this.invoice);

  final MyInvoiceDetail invoice;

  @override
  Widget build(BuildContext context) {
    final i = invoice;
    return CzStack(
      gap: 13,
      children: [
        CzSellerBox(compact: true, name: i.seller.name, addr: i.seller.addr, gstin: i.seller.gstin),
        ..._tallyMirrorSections(i),
        _paymentsSection(i.payments),
        _totalsWidget(i),
        CzKeyValueRow(label: 'Paid so far', value: inr(i.paid)),
        _balance(i, 'Balance due'),
        Center(child: CzStatusChip(i.payStatus.json ?? 'Unknown', kind: CzStatusKind.pay)),
      ],
    );
  }
}

Future<void> showProformaSheet(BuildContext context, ProformaRow row, {required bool agent}) =>
    presentCzSheet<void>(context, (_) => _ProformaSheet(row: row, agent: agent));

class _ProformaSheet extends ConsumerStatefulWidget {
  const _ProformaSheet({required this.row, required this.agent});

  final ProformaRow row;
  final bool agent;

  @override
  ConsumerState<_ProformaSheet> createState() => _ProformaSheetState();
}

class _ProformaSheetState extends ConsumerState<_ProformaSheet> {
  bool _busy = false;

  ProformaLookup get _lookup => (
    id: widget.row.orderId ?? widget.row.id ?? widget.row.slipId!,
    slipId: widget.row.slipId,
    proformaId: widget.row.source == ProformaRowSource.tally ? widget.row.id : null,
  );

  String get _title => widget.row.tallyNumber?.isNotEmpty == true ? widget.row.tallyNumber! : widget.row.slipRef;

  Future<void> _download() async {
    final documents = ref.read(apiProvider).myDocuments;
    final lookup = _lookup;
    setState(() => _busy = true);
    await sharePdf(
      context,
      name: 'Proforma_$_title',
      page: () => documents.getMyProformaDocument(
        id: lookup.id,
        slipId: lookup.slipId,
        proformaId: lookup.proformaId,
      ),
    );
    if (!mounted) return;
    if (widget.agent) return Navigator.of(context).pop();
    setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final lookup = _lookup;
    final detail = ref.watch(myProformaProvider(lookup));
    return CzSheet(
      title: 'Proforma $_title',
      icon: widget.agent ? CzIcons.fileText : null,
      actions: [
        CzButton(
          label: 'Download PDF',
          icon: CzIcons.download,
          variant: widget.agent ? CzButtonVariant.primary : CzButtonVariant.outline,
          onPressed: _busy ? null : _download,
        ),
      ],
      child: LoadState(
        value: detail,
        loading: const CzSkeletonDetail(items: 3),
        onRetry: () => ref.invalidate(myProformaProvider(lookup)),
        builder: (pf) => _ProformaBody(proforma: pf, agent: widget.agent),
      ),
    );
  }
}

class _ProformaBody extends StatelessWidget {
  const _ProformaBody({required this.proforma, required this.agent});

  final ProformaDetail proforma;
  final bool agent;

  @override
  Widget build(BuildContext context) {
    final pf = proforma;
    final packedPct = pf.orderedMetres > 0 ? ((pf.packedMetres / pf.orderedMetres) * 100).round().clamp(0, 100) : 100;
    return CzStack(
      gap: 13,
      children: [
        CzSellerBox(compact: !agent, name: pf.seller.name, addr: pf.seller.addr, gstin: pf.seller.gstin),
        CzInline(
          gap: 6,
          children: [
            CzBadge('Packed ${pf.packedMetres} / ${pf.orderedMetres} m ($packedPct%)', tone: packedPct >= 100 ? CzBadgeTone.ok : CzBadgeTone.warn),
            if (pf.source == ProformaDetailSource.tally) const CzBadge('Tally PROFORMA', tone: CzBadgeTone.info),
            if (pf.tallyInvoiceNumber case final inv? when inv.isNotEmpty) CzBadge('Invoice $inv', tone: CzBadgeTone.info),
          ],
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (agent) CzKeyValueRow(label: 'Billed to', value: pf.customer.business),
            if (pf.customer.gstNo case final gst? when gst.isNotEmpty) CzKeyValueRow(label: 'GST no.', value: gst),
            CzKeyValueRow(label: 'Proforma date', value: fmtDate(pf.date)),
            CzKeyValueRow(label: 'Linked order', value: pf.orderRef),
            if (pf.deliveryNote case final dn? when dn.isNotEmpty)
              CzKeyValueRow(
                label: 'Delivery note',
                value: pf.deliveryNoteDate?.isNotEmpty == true ? '$dn (${pf.deliveryNoteDate})' : dn,
              ),
            if (pf.baleNo case final bale? when bale.isNotEmpty) CzKeyValueRow(label: 'Bale No.', value: bale),
            if (pf.head.transport.isNotEmpty) CzKeyValueRow(label: 'Transport', value: pf.head.transport),
            if (pf.head.lr.isNotEmpty) CzKeyValueRow(label: 'LR number', value: pf.head.lr),
            if (pf.paymentTerms case final pt? when pt.isNotEmpty)
              CzKeyValueRow(label: 'Payment terms', value: pt, divider: false),
          ],
        ),
        if (pf.lines.isNotEmpty)
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const CzSectionTitle('Items'),
              for (var idx = 0; idx < pf.lines.length; idx++)
                CzKeyValueRow(
                  label: '${pf.lines[idx].desc} (${pf.lines[idx].metres} m @ ${inr(pf.lines[idx].rate)})',
                  value: inr(pf.lines[idx].amount),
                  divider: idx < pf.lines.length - 1,
                ),
            ],
          ),
        _paymentsSection(pf.payments, advance: pf.advance),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (agent) const CzSectionTitle('GST breakdown'),
            _totalsBlock(
              subtotal: pf.figures.goods,
              discountPct: pf.figures.discountPct,
              discount: pf.figures.discount,
              taxable: pf.figures.taxable,
              cgst: pf.figures.cgst,
              sgst: pf.figures.sgst,
              igst: pf.figures.igst,
              total: pf.figures.total,
              proformaPct: pf.figures.proformaPct,
              proformaDiscount: pf.figures.proformaDiscount,
              roundOff: pf.figures.roundOff,
              ledgerRows: pf.figures.ledgerRows,
            ),
            CzKeyValueRow(label: agent ? 'Paid' : 'Paid so far', value: inr(pf.paid)),
            CzKeyValueRow(
              label: agent ? 'Balance' : 'Balance due',
              value: inr(pf.balanceDue),
              divider: false,
              trailing: CzText(
                inr(pf.balanceDue),
                size: 12.5,
                weight: 700,
                tone: pf.balanceDue > 0 ? CzTextTone.primary : CzTextTone.success,
                numeric: true,
              ),
            ),
          ],
        ),
        if (pf.narration.isNotEmpty)
          CzKeyValueRow(label: 'Narration', value: pf.narration, divider: false),
        if (agent)
          CzStatusChip(pf.payStatus.json ?? 'Unknown', kind: CzStatusKind.pay)
        else
          Center(child: CzStatusChip(pf.payStatus.json ?? 'Unknown', kind: CzStatusKind.pay)),
      ],
    );
  }
}
