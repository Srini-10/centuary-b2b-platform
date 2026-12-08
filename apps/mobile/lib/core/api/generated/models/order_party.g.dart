// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_party.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_OrderParty _$OrderPartyFromJson(Map<String, dynamic> json) => _OrderParty(
  id: json['id'] as String,
  business: json['business'] as String,
  contact: json['contact'] as String,
  mobile: json['mobile'] as String,
  gstNo: json['gstNo'] as String?,
  address: json['address'] as String,
);

Map<String, dynamic> _$OrderPartyToJson(_OrderParty instance) =>
    <String, dynamic>{
      'id': instance.id,
      'business': instance.business,
      'contact': instance.contact,
      'mobile': instance.mobile,
      'gstNo': instance.gstNo,
      'address': instance.address,
    };
