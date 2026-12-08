// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_placed.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_OrderPlaced _$OrderPlacedFromJson(Map<String, dynamic> json) => _OrderPlaced(
  id: json['id'] as String,
  ref: json['ref'] as String,
  requestNo: json['requestNo'] as String,
  business: json['business'] as String,
  total: json['total'] as num,
  also: (json['also'] as List<dynamic>)
      .map((e) => PlacedOrderRef.fromJson(e as Map<String, dynamic>))
      .toList(),
);

Map<String, dynamic> _$OrderPlacedToJson(_OrderPlaced instance) =>
    <String, dynamic>{
      'id': instance.id,
      'ref': instance.ref,
      'requestNo': instance.requestNo,
      'business': instance.business,
      'total': instance.total,
      'also': instance.also,
    };
