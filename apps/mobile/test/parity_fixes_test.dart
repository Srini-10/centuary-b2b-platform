import 'package:centuary/core/api/generated/export.dart';
import 'package:centuary/core/domain/ordering.dart';
import 'package:centuary/data/invoices_repository.dart';
import 'package:centuary/data/orders_repository.dart';
import 'package:centuary/features/customer/account/customer_invoices_screen.dart';
import 'package:centuary/features/customer/orders/customer_orders_screen.dart';
import 'package:centuary/features/shared/invoice_sheet.dart';
import 'package:centuary/features/shared/order_parts.dart';
import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Widget wrap(Widget child, {List<dynamic> overrides = const []}) {
    return ProviderScope(
      overrides: overrides.cast(),
      child: MaterialApp(
        theme: CzTheme.data(CzTokens.of(CzThemeKey.professional, dark: false)),
        home: Scaffold(body: child),
      ),
    );
  }

  final baseOrder = OrderDetail(
    id: 'ord-1',
    voucherNo: ['SO-901'],
    ref: 'ORD-1042',
    requestNo: 'REQ-1042',
    version: 2,
    status: OrderStatus.packed,
    placedAt: DateTime.parse('2026-10-01T10:00:00Z'),
    orderedAt: DateTime.parse('2026-10-02T11:00:00Z'),
    placedBy: 'Customer',
    partial: false,
    payMode: PayMode.proforma,
    proforma: null,
    rejectReason: '',
    holdReason: '',
    lr: 'LR-4455',
    cutLength: null,
    deliveryMode: DeliveryMode.readyDelivery,
    deliveryDate: null,
    expectedDelivery: null,
    transport: '',
    deliveryPlace: '',
    remarks: '',
    withdrawn: false,
    tally: const OrderTally(
      state: OrderTallyState.inTally,
      voucherNo: 'SO-901',
      orderNo: '1042/26-27',
      invoiceNo: 'INV-8812',
      transporterName: 'KPN Travels',
      deliveryPlace: 'Erode',
      narration: 'Urgent dispatch per SO-901',
    ),
    slips: [
      OrderSlip(
        id: 'slip-1',
        ref: 'PS-120',
        packingType: 'Bale',
        date: DateTime.parse('2026-10-03T00:00:00Z'),
        pieces: 6,
        metres: 150,
        status: SlipStatus.completed,
        source: OrderSlipSource.tally,
        tallyDnNumber: 'DN-77/26-27',
      ),
    ],
    documents: const [],
    fullyPacked: false,
    proformaSlipId: null,
    proformaDue: 18000,
    advance: null,
    bookedGstNo: '33AAAAA0000A1Z5',
    bookedMobile: '9876543210',
    approvalIssues: const [],
    customer: const OrderParty(
      id: 'cust-1',
      business: 'Lakshmi Mills',
      contact: 'Ramesh',
      mobile: '9876543210',
      gstNo: '33AAAAA0000A1Z5',
      address: 'Erode, TN',
    ),
    agent: null,
    lines: const [
      OrderLine(
        id: 'l-1',
        productId: 'p-1',
        name: 'Cotton Twill',
        shortNo: 'CT-10',
        unit: Unit.meters,
        color: null,
        size: null,
        gsm: null,
        qty: 300,
        price: 120,
        tan: null,
        cutPiece: null,
        cutLen: null,
        lineStatus: LineStatus.approved,
        rejectReason: '',
      ),
    ],
    totals: const Totals(
      subtotal: 36000,
      discountPct: 0,
      discount: 0,
      taxable: 36000,
      cgst: 900,
      sgst: 900,
      igst: 0,
      gst: 1800,
      total: 37800,
      proformaPct: 0,
      proformaDiscount: 0,
    ),
    timeline: const [],
  );

  testWidgets('FulfilmentCard and PackingSlipsCard render safe Tally info, DN number, and packed vs ordered metres', (tester) async {
    await tester.pumpWidget(
      wrap(
        SingleChildScrollView(
          child: Column(
            children: [
              FulfilmentCard(order: baseOrder, title: 'Fulfilment details', customer: true),
              PackingSlipsCard(order: baseOrder),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // Fix 1 assertions: safe Tally fields
    expect(find.text('SO-901'), findsOneWidget);
    expect(find.text('1042/26-27'), findsOneWidget);
    expect(find.text('In Tally'), findsOneWidget);
    expect(find.text('INV-8812'), findsOneWidget);
    expect(find.text('KPN Travels'), findsOneWidget);
    expect(find.text('Erode'), findsOneWidget);
    expect(find.text('Urgent dispatch per SO-901'), findsOneWidget);

    // Fix 4 assertions: packing slips card + Tally DN + packed/ordered metres
    expect(find.text('Packing slips'), findsOneWidget);
    expect(find.text('50% Packed'), findsNWidgets(2));
    expect(find.text('150 / 300 m'), findsOneWidget);
    expect(find.text('PS-120 · Bale'), findsOneWidget);
    expect(find.textContaining('Tally DN DN-77/26-27'), findsOneWidget);
    expect(find.text('150 m'), findsOneWidget);
  });

  testWidgets('CustomerOrdersScreen displays Partially packed badge for partially packed active orders', (tester) async {
    expect(isPartiallyPackedMetres(300, 150, OrderStatus.packed), isTrue);
    expect(isPartiallyPackedMetres(300, 300, OrderStatus.packed), isFalse);
    expect(isPartiallyPackedMetres(300, 150, OrderStatus.closed), isFalse);

    final page = MyOrderPage(
      items: [
        MyOrder(
          id: 'ord-1',
          ref: 'ORD-1042',
          placedAt: DateTime.parse('2026-10-01T10:00:00Z'),
          orderedAt: DateTime.parse('2026-10-02T11:00:00Z'),
          business: 'Lakshmi Mills',
          itemCount: 1,
          value: 37800,
          status: OrderStatus.packed,
          orderedMetres: 300,
          packedMetres: 150,
        ),
      ],
      total: 1,
    );

    await tester.pumpWidget(
      wrap(
        const CustomerOrdersScreen(),
        overrides: [myOrdersProvider.overrideWith((ref) => page)],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('ORD-1042'), findsOneWidget);
    expect(find.text('50% Packed'), findsOneWidget);
  });

  testWidgets('Invoice sheet renders payments[] UTR, method, received date, and Tally narration', (tester) async {
    final invoiceSummary = MyInvoice(
      id: 'inv-1',
      number: 'INV-8812',
      date: DateTime.parse('2026-10-05T00:00:00Z'),
      orderRef: 'ORD-1042',
      customerId: 'cust-1',
      business: 'Lakshmi Mills',
      total: 37800,
      paid: 20000,
      payStatus: PayStatus.partiallyPaid,
      reminder: null,
    );
    final invoiceDetail = MyInvoiceDetail(
      id: 'inv-1',
      number: 'INV-8812',
      date: DateTime.parse('2026-10-05T00:00:00Z'),
      orderRef: 'ORD-1042',
      customerId: 'cust-1',
      business: 'Lakshmi Mills',
      total: 37800,
      paid: 20000,
      payStatus: PayStatus.partiallyPaid,
      reminder: null,
      gstNo: '33AAAAA0000A1Z5',
      totals: const InvoiceTotals(
        subtotal: 36000,
        discountPct: 0,
        discount: 0,
        proformaPct: 0,
        proformaDiscount: 0,
        taxable: 36000,
        cgst: 900,
        sgst: 900,
        igst: 0,
        total: 37800,
      ),
      remindersOn: false,
      seller: const Seller(
        name: 'Centuary Mills',
        office: 'Centuary HQ',
        addr: 'Erode',
        gstin: '33CCCCC0000C1Z1',
        phone: '0424-2222222',
        mobile: '9876543210',
        offMobile: '9876543210',
        email: 'billing@centuary.example',
        jurisdiction: 'Erode',
      ),
      payments: [
        Payment(
          id: 'pay-1',
          method: PayMethod.bankTransfer,
          ref: 'UTR-998877',
          amount: 20000,
          receivedAt: DateTime.parse('2026-10-06T00:00:00Z'),
          notes: 'Part payment via NEFT',
        ),
      ],
    );

    await tester.pumpWidget(
      wrap(
        Builder(
          builder: (context) => TextButton(
            onPressed: () => showInvoiceSheet(context, invoiceSummary, agent: false),
            child: const Text('Open Invoice'),
          ),
        ),
        overrides: [myInvoiceProvider('inv-1').overrideWith((ref) => invoiceDetail)],
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Open Invoice'));
    await tester.pumpAndSettle();

    expect(find.text('Payments recorded'), findsOneWidget);
    expect(find.textContaining('Bank Transfer'), findsOneWidget);
    expect(find.textContaining('UTR-998877'), findsOneWidget);
    expect(find.textContaining('Part payment via NEFT'), findsOneWidget);
  });

  testWidgets('CustomerInvoicesScreen switches to Proforma tab and opens Proforma sheet', (tester) async {
    final invPage = MyInvoices(items: const [], remindersOn: false);
    final pfRow = ProformaRow(
      id: 'pf-1',
      source: ProformaRowSource.tally,
      tallyNumber: 'PF-301/26-27',
      orderId: 'ord-1',
      orderRef: 'ORD-1042',
      slipId: 'slip-1',
      slipRef: 'PS-120',
      date: DateTime.parse('2026-10-04T00:00:00Z'),
      customerId: 'cust-1',
      business: 'Lakshmi Mills',
      payMode: PayMode.proforma,
      orderStatus: OrderStatus.packed,
      orderedMetres: 300,
      packedMetres: 150,
      total: 18900,
      paid: 10000,
      payStatus: PayStatus.partiallyPaid,
      tallyInvoiceId: null,
      tallyInvoiceNumber: null,
    );
    final pfDetail = ProformaDetail(
      id: 'pf-1',
      source: ProformaDetailSource.tally,
      tallyNumber: 'PF-301/26-27',
      orderId: 'ord-1',
      orderRef: 'ORD-1042',
      orderDate: DateTime.parse('2026-10-02T00:00:00Z'),
      orderStatus: OrderStatus.packed,
      slipId: 'slip-1',
      slipRef: 'PS-120',
      date: DateTime.parse('2026-10-04T00:00:00Z'),
      deliveryNote: 'DN-77/26-27',
      deliveryNoteDate: '2026-10-03',
      baleNo: 'B-12',
      eWayBillNo: null,
      payMode: PayMode.proforma,
      payStatus: PayStatus.partiallyPaid,
      tallyInvoiceId: null,
      tallyInvoiceNumber: null,
      seller: const Seller(
        name: 'Centuary Mills',
        office: 'Centuary HQ',
        addr: 'Erode',
        gstin: '33CCCCC0000C1Z1',
        phone: '0424-2222222',
        mobile: '9876543210',
        offMobile: '9876543210',
        email: 'billing@centuary.example',
        jurisdiction: 'Erode',
      ),
      customer: const Customer2(
        id: 'cust-1',
        business: 'Lakshmi Mills',
        address: 'Erode',
        gstNo: '33AAAAA0000A1Z5',
        city: 'Erode',
        agentName: null,
      ),
      head: const Head(transport: 'KPN Travels', bookedTo: 'Erode', lr: ''),
      lines: const [
        InvoiceLine(
          lNo: '1',
          orderNo: 'ORD-1042',
          desc: 'Cotton Twill',
          bale: 'B-12',
          pieces: '6',
          metres: 150,
          rate: 120,
          amount: 18000,
          parts: [],
        ),
      ],
      orderedMetres: 300,
      packedMetres: 150,
      figures: const InvoiceFigures(
        goods: 18000,
        discountPct: 0,
        discount: 0,
        proformaPct: 0,
        proformaDiscount: 0,
        taxable: 18000,
        cgst: 450,
        sgst: 450,
        igst: 0,
        total: 18900,
      ),
      advance: null,
      paid: 10000,
      balanceDue: 8900,
      payments: [
        Payment(
          id: 'pay-pf-1',
          method: PayMethod.upi,
          ref: 'UPI-554433',
          amount: 10000,
          receivedAt: DateTime.parse('2026-10-04T00:00:00Z'),
          notes: 'Proforma advance',
        ),
      ],
      narration: 'Packed 50%',
    );

    await tester.pumpWidget(
      wrap(
        const CustomerInvoicesScreen(),
        overrides: [
          myInvoicesProvider.overrideWith((ref) => invPage),
          myProformasProvider.overrideWith((ref) => ProformaPage(items: [pfRow], total: 1)),
          myProformaProvider((id: 'ord-1', slipId: 'slip-1', proformaId: 'pf-1')).overrideWith((ref) => pfDetail),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Tax Invoices'), findsOneWidget);
    expect(find.text('Proforma'), findsOneWidget);

    await tester.tap(find.text('Proforma'));
    await tester.pumpAndSettle();

    expect(find.text('PF-301/26-27'), findsOneWidget);
    expect(find.textContaining('150/300 m'), findsOneWidget);

    await tester.tap(find.text('PF-301/26-27'));
    await tester.pumpAndSettle();

    expect(find.text('Proforma PF-301/26-27'), findsOneWidget);
    expect(find.text('Tally PROFORMA'), findsOneWidget);
    expect(find.textContaining('UPI-554433'), findsOneWidget);
    expect(find.textContaining('Proforma advance'), findsOneWidget);
  });
}
