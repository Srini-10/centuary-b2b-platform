// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'offers.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Offers _$OffersFromJson(Map<String, dynamic> json) => _Offers(
  label: json['label'] as String,
  pct: json['pct'] as num,
  type: Type.fromJson(json['type'] as String),
  id: json['id'] as String?,
);

Map<String, dynamic> _$OffersToJson(_Offers instance) => <String, dynamic>{
  'label': instance.label,
  'pct': instance.pct,
  'type': _$TypeEnumMap[instance.type]!,
  'id': instance.id,
};

const _$TypeEnumMap = {
  Type.proforma: 'proforma',
  Type.volume: 'volume',
  Type.general: 'general',
  Type.$unknown: r'$unknown',
};
