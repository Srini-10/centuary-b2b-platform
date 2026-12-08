// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'applied_offer.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_AppliedOffer _$AppliedOfferFromJson(Map<String, dynamic> json) =>
    _AppliedOffer(
      label: json['label'] as String,
      pct: json['pct'] as num,
      type: OfferType.fromJson(json['type'] as String),
      id: json['id'] as String?,
    );

Map<String, dynamic> _$AppliedOfferToJson(_AppliedOffer instance) =>
    <String, dynamic>{
      'label': instance.label,
      'pct': instance.pct,
      'type': _$OfferTypeEnumMap[instance.type]!,
      'id': instance.id,
    };

const _$OfferTypeEnumMap = {
  OfferType.proforma: 'proforma',
  OfferType.volume: 'volume',
  OfferType.general: 'general',
  OfferType.$unknown: r'$unknown',
};
