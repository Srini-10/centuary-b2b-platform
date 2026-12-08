// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'my_invoice_detail.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_MyInvoiceDetail _$MyInvoiceDetailFromJson(Map<String, dynamic> json) =>
    _MyInvoiceDetail(
      id: json['id'] as String,
      number: json['number'] as String,
      date: DateTime.parse(json['date'] as String),
      orderRef: json['orderRef'] as String,
      customerId: json['customerId'] as String,
      business: json['business'] as String,
      total: json['total'] as num,
      paid: json['paid'] as num,
      payStatus: PayStatus.fromJson(json['payStatus'] as String),
      reminder: json['reminder'] == null
          ? null
          : Reminder.fromJson(json['reminder'] as Map<String, dynamic>),
      gstNo: json['gstNo'] as String?,
      totals: InvoiceTotals.fromJson(json['totals'] as Map<String, dynamic>),
      remindersOn: json['remindersOn'] as bool,
      seller: Seller.fromJson(json['seller'] as Map<String, dynamic>),
      payments:
          (json['payments'] as List<dynamic>?)
              ?.map((e) => Payment.fromJson(e as Map<String, dynamic>))
              .toList() ??
          const [],
      pdfUrl: json['pdfUrl'] as String?,
      lines: (json['lines'] as List<dynamic>?)
          ?.map((e) => InvoiceLine.fromJson(e as Map<String, dynamic>))
          .toList(),
      ledgerRows: (json['ledgerRows'] as List<dynamic>?)
          ?.map((e) => TallyLedgerRowOutput.fromJson(e as Map<String, dynamic>))
          .toList(),
      irn: json['irn'] as String?,
      ackNo: json['ackNo'] as String?,
      ackDate: json['ackDate'] as String?,
      qrCode: json['qrCode'] as String?,
      eWayBillNo: json['eWayBillNo'] as String?,
      dispatchDocNo: json['dispatchDocNo'] as String?,
      baleNo: json['baleNo'] as String?,
      deliveryNote: json['deliveryNote'] as String?,
      deliveryNoteDate: json['deliveryNoteDate'] as String?,
      orderDate: json['orderDate'] == null
          ? null
          : DateTime.parse(json['orderDate'] as String),
      agentName: json['agentName'] as String?,
      paymentTerms: json['paymentTerms'] as String?,
    );

Map<String, dynamic> _$MyInvoiceDetailToJson(_MyInvoiceDetail instance) =>
    <String, dynamic>{
      'id': instance.id,
      'number': instance.number,
      'date': instance.date.toIso8601String(),
      'orderRef': instance.orderRef,
      'customerId': instance.customerId,
      'business': instance.business,
      'total': instance.total,
      'paid': instance.paid,
      'payStatus': _$PayStatusEnumMap[instance.payStatus]!,
      'reminder': instance.reminder,
      'gstNo': instance.gstNo,
      'totals': instance.totals,
      'remindersOn': instance.remindersOn,
      'seller': instance.seller,
      'payments': instance.payments,
      'pdfUrl': instance.pdfUrl,
      'lines': instance.lines,
      'ledgerRows': instance.ledgerRows,
      'irn': instance.irn,
      'ackNo': instance.ackNo,
      'ackDate': instance.ackDate,
      'qrCode': instance.qrCode,
      'eWayBillNo': instance.eWayBillNo,
      'dispatchDocNo': instance.dispatchDocNo,
      'baleNo': instance.baleNo,
      'deliveryNote': instance.deliveryNote,
      'deliveryNoteDate': instance.deliveryNoteDate,
      'orderDate': instance.orderDate?.toIso8601String(),
      'agentName': instance.agentName,
      'paymentTerms': instance.paymentTerms,
    };

const _$PayStatusEnumMap = {
  PayStatus.pendingPayment: 'Pending Payment',
  PayStatus.partiallyPaid: 'Partially Paid',
  PayStatus.fullyPaid: 'Fully Paid',
  PayStatus.verified: 'Verified',
  PayStatus.closed: 'Closed',
  PayStatus.$unknown: r'$unknown',
};
