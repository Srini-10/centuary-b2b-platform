// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_tally.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_OrderTally _$OrderTallyFromJson(Map<String, dynamic> json) => _OrderTally(
  state: OrderTallyState.fromJson(json['state'] as String),
  voucherNo: json['voucherNo'] as String,
  orderNo: json['orderNo'] as String,
  transporterName: json['transporterName'] as String,
  deliveryPlace: json['deliveryPlace'] as String,
  narration: json['narration'] as String,
  invoiceNo: json['invoiceNo'] as String?,
  lineAgentName: json['lineAgentName'] as String?,
  sentAt: json['sentAt'] == null
      ? null
      : DateTime.parse(json['sentAt'] as String),
  message: json['message'] as String?,
);

Map<String, dynamic> _$OrderTallyToJson(_OrderTally instance) =>
    <String, dynamic>{
      'state': _$OrderTallyStateEnumMap[instance.state]!,
      'voucherNo': instance.voucherNo,
      'orderNo': instance.orderNo,
      'transporterName': instance.transporterName,
      'deliveryPlace': instance.deliveryPlace,
      'narration': instance.narration,
      'invoiceNo': instance.invoiceNo,
      'lineAgentName': instance.lineAgentName,
      'sentAt': instance.sentAt?.toIso8601String(),
      'message': instance.message,
    };

const _$OrderTallyStateEnumMap = {
  OrderTallyState.queued: 'queued',
  OrderTallyState.inTally: 'in_tally',
  OrderTallyState.failed: 'failed',
  OrderTallyState.$unknown: r'$unknown',
};
