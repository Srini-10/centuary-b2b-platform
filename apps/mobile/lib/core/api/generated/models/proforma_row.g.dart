// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'proforma_row.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_ProformaRow _$ProformaRowFromJson(Map<String, dynamic> json) => _ProformaRow(
  orderId: json['orderId'] as String?,
  orderRef: json['orderRef'] as String,
  slipId: json['slipId'] as String?,
  slipRef: json['slipRef'] as String,
  date: DateTime.parse(json['date'] as String),
  customerId: json['customerId'] as String?,
  business: json['business'] as String,
  payMode: PayMode.fromJson(json['payMode'] as String),
  orderStatus: json['orderStatus'] == null
      ? null
      : OrderStatus.fromJson(json['orderStatus'] as String),
  orderedMetres: json['orderedMetres'] as num,
  packedMetres: json['packedMetres'] as num,
  total: json['total'] as num,
  paid: json['paid'] as num,
  payStatus: PayStatus.fromJson(json['payStatus'] as String),
  tallyInvoiceId: json['tallyInvoiceId'] as String?,
  tallyInvoiceNumber: json['tallyInvoiceNumber'] as String?,
  id: json['id'] as String?,
  source: json['source'] == null
      ? null
      : ProformaRowSource.fromJson(json['source'] as String),
  tallyNumber: json['tallyNumber'] as String?,
);

Map<String, dynamic> _$ProformaRowToJson(_ProformaRow instance) =>
    <String, dynamic>{
      'orderId': instance.orderId,
      'orderRef': instance.orderRef,
      'slipId': instance.slipId,
      'slipRef': instance.slipRef,
      'date': instance.date.toIso8601String(),
      'customerId': instance.customerId,
      'business': instance.business,
      'payMode': _$PayModeEnumMap[instance.payMode]!,
      'orderStatus': _$OrderStatusEnumMap[instance.orderStatus],
      'orderedMetres': instance.orderedMetres,
      'packedMetres': instance.packedMetres,
      'total': instance.total,
      'paid': instance.paid,
      'payStatus': _$PayStatusEnumMap[instance.payStatus]!,
      'tallyInvoiceId': instance.tallyInvoiceId,
      'tallyInvoiceNumber': instance.tallyInvoiceNumber,
      'id': instance.id,
      'source': _$ProformaRowSourceEnumMap[instance.source],
      'tallyNumber': instance.tallyNumber,
    };

const _$PayModeEnumMap = {
  PayMode.normal: 'Normal',
  PayMode.proforma: 'Proforma',
  PayMode.$unknown: r'$unknown',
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

const _$PayStatusEnumMap = {
  PayStatus.pendingPayment: 'Pending Payment',
  PayStatus.partiallyPaid: 'Partially Paid',
  PayStatus.fullyPaid: 'Fully Paid',
  PayStatus.verified: 'Verified',
  PayStatus.closed: 'Closed',
  PayStatus.$unknown: r'$unknown',
};

const _$ProformaRowSourceEnumMap = {
  ProformaRowSource.tally: 'tally',
  ProformaRowSource.slip: 'slip',
  ProformaRowSource.$unknown: r'$unknown',
};
