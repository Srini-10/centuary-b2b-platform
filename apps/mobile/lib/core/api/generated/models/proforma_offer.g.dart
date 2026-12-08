// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'proforma_offer.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_ProformaOffer _$ProformaOfferFromJson(Map<String, dynamic> json) =>
    _ProformaOffer(
      id: json['id'] as String,
      label: json['label'] as String,
      minAmount: json['minAmount'] as num,
      pct: json['pct'] as num,
      type: json['type'] == null
          ? OfferType.proforma
          : OfferType.fromJson(json['type'] as String),
    );

Map<String, dynamic> _$ProformaOfferToJson(_ProformaOffer instance) =>
    <String, dynamic>{
      'id': instance.id,
      'label': instance.label,
      'minAmount': instance.minAmount,
      'pct': instance.pct,
      'type': _$OfferTypeEnumMap[instance.type]!,
    };

const _$OfferTypeEnumMap = {
  OfferType.proforma: 'proforma',
  OfferType.volume: 'volume',
  OfferType.general: 'general',
  OfferType.$unknown: r'$unknown',
};
