// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'my_order.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_MyOrder _$MyOrderFromJson(Map<String, dynamic> json) => _MyOrder(
  id: json['id'] as String,
  ref: json['ref'] as String,
  placedAt: DateTime.parse(json['placedAt'] as String),
  orderedAt: json['orderedAt'] == null
      ? null
      : DateTime.parse(json['orderedAt'] as String),
  business: json['business'] as String,
  itemCount: (json['itemCount'] as num).toInt(),
  value: json['value'] as num,
  status: OrderStatus.fromJson(json['status'] as String),
  orderedMetres: json['orderedMetres'] as num? ?? 0,
  packedMetres: json['packedMetres'] as num? ?? 0,
);

Map<String, dynamic> _$MyOrderToJson(_MyOrder instance) => <String, dynamic>{
  'id': instance.id,
  'ref': instance.ref,
  'placedAt': instance.placedAt.toIso8601String(),
  'orderedAt': instance.orderedAt?.toIso8601String(),
  'business': instance.business,
  'itemCount': instance.itemCount,
  'value': instance.value,
  'status': _$OrderStatusEnumMap[instance.status]!,
  'orderedMetres': instance.orderedMetres,
  'packedMetres': instance.packedMetres,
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
