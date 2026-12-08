// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'placed_order_ref.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_PlacedOrderRef _$PlacedOrderRefFromJson(Map<String, dynamic> json) =>
    _PlacedOrderRef(
      id: json['id'] as String,
      ref: json['ref'] as String,
      requestNo: json['requestNo'] as String,
      total: json['total'] as num,
    );

Map<String, dynamic> _$PlacedOrderRefToJson(_PlacedOrderRef instance) =>
    <String, dynamic>{
      'id': instance.id,
      'ref': instance.ref,
      'requestNo': instance.requestNo,
      'total': instance.total,
    };
