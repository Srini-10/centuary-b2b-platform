// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'customer2.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Customer2 _$Customer2FromJson(Map<String, dynamic> json) => _Customer2(
  id: json['id'] as String?,
  business: json['business'] as String,
  address: json['address'] as String,
  gstNo: json['gstNo'] as String?,
  city: json['city'] as String,
  agentName: json['agentName'] as String?,
);

Map<String, dynamic> _$Customer2ToJson(_Customer2 instance) =>
    <String, dynamic>{
      'id': instance.id,
      'business': instance.business,
      'address': instance.address,
      'gstNo': instance.gstNo,
      'city': instance.city,
      'agentName': instance.agentName,
    };
