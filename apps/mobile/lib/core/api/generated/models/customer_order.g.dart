// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'customer_order.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_CustomerOrder _$CustomerOrderFromJson(Map<String, dynamic> json) =>
    _CustomerOrder(
      id: json['id'] as String,
      ref: json['ref'] as String,
      numbered: json['numbered'] as bool,
      placedAt: DateTime.parse(json['placedAt'] as String),
      orderedAt: json['orderedAt'] == null
          ? null
          : DateTime.parse(json['orderedAt'] as String),
      itemCount: (json['itemCount'] as num).toInt(),
      value: json['value'] as num,
      status: OrderStatus.fromJson(json['status'] as String),
    );

Map<String, dynamic> _$CustomerOrderToJson(_CustomerOrder instance) =>
    <String, dynamic>{
      'id': instance.id,
      'ref': instance.ref,
      'numbered': instance.numbered,
      'placedAt': instance.placedAt.toIso8601String(),
      'orderedAt': instance.orderedAt?.toIso8601String(),
      'itemCount': instance.itemCount,
      'value': instance.value,
      'status': _$OrderStatusEnumMap[instance.status]!,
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
