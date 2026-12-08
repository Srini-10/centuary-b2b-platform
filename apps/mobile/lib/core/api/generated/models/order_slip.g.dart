// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_slip.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_OrderSlip _$OrderSlipFromJson(Map<String, dynamic> json) => _OrderSlip(
  id: json['id'] as String,
  ref: json['ref'] as String,
  packingType: json['packingType'] as String,
  date: DateTime.parse(json['date'] as String),
  pieces: (json['pieces'] as num).toInt(),
  metres: json['metres'] as num,
  status: SlipStatus.fromJson(json['status'] as String),
  cancelReason: json['cancelReason'] as String?,
  source: json['source'] == null
      ? null
      : OrderSlipSource.fromJson(json['source'] as String),
  tallyDnNumber: json['tallyDnNumber'] as String?,
);

Map<String, dynamic> _$OrderSlipToJson(_OrderSlip instance) =>
    <String, dynamic>{
      'id': instance.id,
      'ref': instance.ref,
      'packingType': instance.packingType,
      'date': instance.date.toIso8601String(),
      'pieces': instance.pieces,
      'metres': instance.metres,
      'status': _$SlipStatusEnumMap[instance.status]!,
      'cancelReason': instance.cancelReason,
      'source': _$OrderSlipSourceEnumMap[instance.source],
      'tallyDnNumber': instance.tallyDnNumber,
    };

const _$SlipStatusEnumMap = {
  SlipStatus.draft: 'Draft',
  SlipStatus.completed: 'Completed',
  SlipStatus.cancelled: 'Cancelled',
  SlipStatus.$unknown: r'$unknown',
};

const _$OrderSlipSourceEnumMap = {
  OrderSlipSource.app: 'app',
  OrderSlipSource.tally: 'tally',
  OrderSlipSource.$unknown: r'$unknown',
};
