// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'proforma_detail.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_ProformaDetail _$ProformaDetailFromJson(Map<String, dynamic> json) =>
    _ProformaDetail(
      orderId: json['orderId'] as String?,
      orderRef: json['orderRef'] as String,
      orderDate: json['orderDate'] == null
          ? null
          : DateTime.parse(json['orderDate'] as String),
      orderStatus: json['orderStatus'] == null
          ? null
          : OrderStatus.fromJson(json['orderStatus'] as String),
      slipId: json['slipId'] as String?,
      slipRef: json['slipRef'] as String,
      date: DateTime.parse(json['date'] as String),
      deliveryNote: json['deliveryNote'] as String?,
      deliveryNoteDate: json['deliveryNoteDate'] as String?,
      baleNo: json['baleNo'] as String?,
      eWayBillNo: json['eWayBillNo'] as String?,
      payMode: PayMode.fromJson(json['payMode'] as String),
      payStatus: PayStatus.fromJson(json['payStatus'] as String),
      tallyInvoiceId: json['tallyInvoiceId'] as String?,
      tallyInvoiceNumber: json['tallyInvoiceNumber'] as String?,
      seller: Seller.fromJson(json['seller'] as Map<String, dynamic>),
      customer: Customer2.fromJson(json['customer'] as Map<String, dynamic>),
      head: Head.fromJson(json['head'] as Map<String, dynamic>),
      lines: (json['lines'] as List<dynamic>)
          .map((e) => InvoiceLine.fromJson(e as Map<String, dynamic>))
          .toList(),
      orderedMetres: json['orderedMetres'] as num,
      packedMetres: json['packedMetres'] as num,
      figures: InvoiceFigures.fromJson(json['figures'] as Map<String, dynamic>),
      advance: json['advance'] == null
          ? null
          : Advance.fromJson(json['advance'] as Map<String, dynamic>),
      paid: json['paid'] as num,
      balanceDue: json['balanceDue'] as num,
      payments: (json['payments'] as List<dynamic>)
          .map((e) => Payment.fromJson(e as Map<String, dynamic>))
          .toList(),
      narration: json['narration'] as String,
      id: json['id'] as String?,
      source: json['source'] == null
          ? null
          : ProformaDetailSource.fromJson(json['source'] as String),
      tallyNumber: json['tallyNumber'] as String?,
      dispatchDocNo: json['dispatchDocNo'] as String?,
      paymentTerms: json['paymentTerms'] as String?,
    );

Map<String, dynamic> _$ProformaDetailToJson(_ProformaDetail instance) =>
    <String, dynamic>{
      'orderId': instance.orderId,
      'orderRef': instance.orderRef,
      'orderDate': instance.orderDate?.toIso8601String(),
      'orderStatus': _$OrderStatusEnumMap[instance.orderStatus],
      'slipId': instance.slipId,
      'slipRef': instance.slipRef,
      'date': instance.date.toIso8601String(),
      'deliveryNote': instance.deliveryNote,
      'deliveryNoteDate': instance.deliveryNoteDate,
      'baleNo': instance.baleNo,
      'eWayBillNo': instance.eWayBillNo,
      'payMode': _$PayModeEnumMap[instance.payMode]!,
      'payStatus': _$PayStatusEnumMap[instance.payStatus]!,
      'tallyInvoiceId': instance.tallyInvoiceId,
      'tallyInvoiceNumber': instance.tallyInvoiceNumber,
      'seller': instance.seller,
      'customer': instance.customer,
      'head': instance.head,
      'lines': instance.lines,
      'orderedMetres': instance.orderedMetres,
      'packedMetres': instance.packedMetres,
      'figures': instance.figures,
      'advance': instance.advance,
      'paid': instance.paid,
      'balanceDue': instance.balanceDue,
      'payments': instance.payments,
      'narration': instance.narration,
      'id': instance.id,
      'source': _$ProformaDetailSourceEnumMap[instance.source],
      'tallyNumber': instance.tallyNumber,
      'dispatchDocNo': instance.dispatchDocNo,
      'paymentTerms': instance.paymentTerms,
    };

const _$OrderStatusEnumMap = {
  OrderStatus.pendingApproval: 'Pending Approval',
  OrderStatus.approved: 'Approved',
  OrderStatus.packed: 'Packed',
  OrderStatus.proformaInvoice: 'Proforma Invoice',
  OrderStatus.paymentConfirmed: 'Payment Confirmed',
  OrderStatus.invoiceGenerated: 'Invoice Generated',
  OrderStatus.dispatched: 'Dispatched',
  OrderStatus.closed: 'Closed',
  OrderStatus.rejected: 'Rejected',
  OrderStatus.onHold: 'On Hold',
  OrderStatus.cancelled: 'Cancelled',
  OrderStatus.$unknown: r'$unknown',
};

const _$PayModeEnumMap = {
  PayMode.normal: 'Normal',
  PayMode.proforma: 'Proforma',
  PayMode.$unknown: r'$unknown',
};

const _$PayStatusEnumMap = {
  PayStatus.pendingPayment: 'Pending Payment',
  PayStatus.partiallyPaid: 'Partially Paid',
  PayStatus.fullyPaid: 'Fully Paid',
  PayStatus.verified: 'Verified',
  PayStatus.closed: 'Closed',
  PayStatus.$unknown: r'$unknown',
};

const _$ProformaDetailSourceEnumMap = {
  ProformaDetailSource.tally: 'tally',
  ProformaDetailSource.slip: 'slip',
  ProformaDetailSource.$unknown: r'$unknown',
};
